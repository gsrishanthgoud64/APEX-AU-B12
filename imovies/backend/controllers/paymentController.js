const crypto = require('crypto');
const { getDbStatus } = require('../config/db');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Show = require('../models/Show');
const env = require('../config/env');
const {
  getRazorpayClient,
  verifyRazorpaySignature,
  isRazorpayConfigured,
} = require('../utils/razorpayClient');
const { generateTicketQR } = require('../utils/qrGenerator');
const { pruneExpiredLocks } = require('./showController');
const { genId, readDb, writeDb } = require('../utils/localStore');

async function createPaymentOrder(req, res, next) {
  try {
    const { bookingId } = req.body;
    if (!bookingId) return res.status(400).json({ message: 'bookingId is required.' });

    let booking;
    if (getDbStatus().connected) {
      booking = await Booking.findById(bookingId);
    } else {
      const db = readDb();
      booking = db.bookings.find((b) => b._id === bookingId);
    }

    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (String(booking.user) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Forbidden: booking belongs to another user.' });
    }
    if (booking.bookingStatus === 'confirmed' || booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Booking is already paid and confirmed.' });
    }
    if (booking.lockExpiresAt && new Date(booking.lockExpiresAt) <= new Date()) {
      return res.status(410).json({ message: 'Seat lock has expired. Please re-select seats.' });
    }

    const amountPaise = Math.round(booking.totalAmount * 100);

    // If Razorpay keys are not configured yet, return transparent Sandbox Test Mode order
    if (!isRazorpayConfigured()) {
      const testOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
      if (getDbStatus().connected) {
        const payment = await Payment.create({
          booking: booking._id,
          user: req.user._id,
          razorpayOrderId: testOrderId,
          amount: booking.totalAmount,
          currency: 'INR',
          status: 'created',
          method: 'razorpay_sandbox_demo',
        });
        return res.status(201).json({
          demoMode: true,
          configured: false,
          order: { id: testOrderId, amount: amountPaise, currency: 'INR' },
          keyId: null,
          paymentId: payment._id,
        });
      }

      const db = readDb();
      const payment = {
        _id: genId(),
        booking: booking._id,
        user: req.user._id,
        razorpayOrderId: testOrderId,
        razorpayPaymentId: '',
        razorpaySignature: '',
        amount: booking.totalAmount,
        currency: 'INR',
        status: 'created',
        method: 'razorpay_sandbox_demo',
        createdAt: new Date().toISOString(),
      };
      db.payments.unshift(payment);
      writeDb(db);
      return res.status(201).json({
        demoMode: true,
        configured: false,
        order: { id: testOrderId, amount: amountPaise, currency: 'INR' },
        keyId: null,
        paymentId: payment._id,
      });
    }

    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: booking.bookingCode,
      notes: {
        bookingId: String(booking._id),
        userId: String(req.user._id),
      },
    });

    if (getDbStatus().connected) {
      const payment = await Payment.create({
        booking: booking._id,
        user: req.user._id,
        razorpayOrderId: order.id,
        amount: booking.totalAmount,
        currency: 'INR',
        status: 'created',
      });
      return res.status(201).json({
        demoMode: false,
        configured: true,
        order,
        keyId: env.razorpayKeyId,
        paymentId: payment._id,
      });
    }

    const db = readDb();
    const payment = {
      _id: genId(),
      booking: booking._id,
      user: req.user._id,
      razorpayOrderId: order.id,
      razorpayPaymentId: '',
      razorpaySignature: '',
      amount: booking.totalAmount,
      currency: 'INR',
      status: 'created',
      method: 'razorpay',
      createdAt: new Date().toISOString(),
    };
    db.payments.unshift(payment);
    writeDb(db);

    res.status(201).json({
      demoMode: false,
      configured: true,
      order,
      keyId: env.razorpayKeyId,
      paymentId: payment._id,
    });
  } catch (error) {
    next(error);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      demoConfirm,
    } = req.body;

    if (!bookingId || !razorpay_order_id) {
      return res.status(400).json({ message: 'bookingId and razorpay_order_id are required.' });
    }

    const usingDemo = Boolean(demoConfirm && !isRazorpayConfigured());
    if (!usingDemo) {
      if (!razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({
          message: 'razorpay_payment_id and razorpay_signature are required.',
        });
      }
      const isSignatureValid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });
      if (!isSignatureValid) {
        return res.status(400).json({ message: 'Payment signature verification failed.' });
      }
    }

    const finalPaymentId =
      razorpay_payment_id || `pay_test_${crypto.randomBytes(6).toString('hex')}`;

    if (getDbStatus().connected) {
      const booking = await Booking.findById(bookingId)
        .populate('movie')
        .populate('theatre')
        .populate('show');
      if (!booking) return res.status(404).json({ message: 'Booking not found.' });
      if (String(booking.user) !== String(req.user._id)) {
        return res.status(403).json({ message: 'Forbidden: booking belongs to another user.' });
      }

      const paymentRecord = await Payment.findOne({
        booking: booking._id,
        razorpayOrderId: razorpay_order_id,
      });
      if (!paymentRecord) return res.status(404).json({ message: 'Payment order not found.' });

      await pruneExpiredLocks(booking.show._id);
      const seatCodes = booking.seats.map((s) => s.seatCode);
      const now = new Date();

      const bookedShow = await Show.findOneAndUpdate(
        {
          _id: booking.show._id,
          'bookedSeats.seatCode': { $nin: seatCodes },
          lockedSeats: {
            $not: {
              $elemMatch: {
                seatCode: { $in: seatCodes },
                user: { $ne: booking.user },
                expiresAt: { $gt: now },
              },
            },
          },
        },
        {
          $pull: { lockedSeats: { seatCode: { $in: seatCodes }, user: booking.user } },
          $push: {
            bookedSeats: {
              $each: seatCodes.map((seatCode) => ({
                seatCode,
                booking: booking._id,
                user: booking.user,
              })),
            },
          },
        },
        { new: true }
      );

      if (!bookedShow) {
        return res.status(409).json({ message: 'Seats were claimed before verification completed.' });
      }

      const { qrPayload, qrCodeDataUrl } = await generateTicketQR({
        bookingCode: booking.bookingCode,
        showId: booking.show._id,
        movieTitle: booking.movie.title,
        theatreName: booking.theatre.name,
        showDate: booking.show.showDate,
        showTime: booking.show.showTime,
        seats: booking.seats,
      });

      paymentRecord.razorpayPaymentId = finalPaymentId;
      paymentRecord.razorpaySignature = razorpay_signature || 'sandbox_demo_verified';
      paymentRecord.status = 'verified';
      paymentRecord.verifiedAt = new Date();
      await paymentRecord.save();

      booking.paymentStatus = 'paid';
      booking.bookingStatus = 'confirmed';
      booking.qrPayload = qrPayload;
      booking.qrCodeDataUrl = qrCodeDataUrl;
      await booking.save();

      const populated = await Booking.findById(booking._id)
        .populate('movie')
        .populate('theatre')
        .populate('screen')
        .populate('show');

      return res.json({ verified: true, booking: populated, payment: paymentRecord });
    }

    const db = readDb();
    const booking = db.bookings.find((b) => b._id === bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (booking.user !== req.user._id) {
      return res.status(403).json({ message: 'Forbidden: booking belongs to another user.' });
    }

    const paymentRecord = db.payments.find(
      (p) => p.booking === booking._id && p.razorpayOrderId === razorpay_order_id
    );
    if (!paymentRecord) return res.status(404).json({ message: 'Payment order not found.' });

    const show = db.shows.find((s) => s._id === booking.show);
    const movie = db.movies.find((m) => m._id === booking.movie);
    const theatre = db.theatres.find((t) => t._id === booking.theatre);
    const screen = db.screens.find((sc) => sc._id === booking.screen);

    const seatCodes = booking.seats.map((s) => s.seatCode);
    const alreadyBooked = new Set((show.bookedSeats || []).map((b) => b.seatCode));
    if (seatCodes.some((c) => alreadyBooked.has(c))) {
      return res.status(409).json({ message: 'Seats were claimed before verification completed.' });
    }

    show.lockedSeats = (show.lockedSeats || []).filter(
      (l) => !(seatCodes.includes(l.seatCode) && l.user === booking.user)
    );
    seatCodes.forEach((seatCode) => {
      show.bookedSeats.push({ seatCode, booking: booking._id, user: booking.user });
    });

    const { qrPayload, qrCodeDataUrl } = await generateTicketQR({
      bookingCode: booking.bookingCode,
      showId: show._id,
      movieTitle: movie?.title || 'Movie',
      theatreName: theatre?.name || 'IMOVIES',
      showDate: show.showDate,
      showTime: show.showTime,
      seats: booking.seats,
    });

    paymentRecord.razorpayPaymentId = finalPaymentId;
    paymentRecord.razorpaySignature = razorpay_signature || 'sandbox_demo_verified';
    paymentRecord.status = 'verified';
    paymentRecord.verifiedAt = new Date().toISOString();

    booking.paymentStatus = 'paid';
    booking.bookingStatus = 'confirmed';
    booking.qrPayload = qrPayload;
    booking.qrCodeDataUrl = qrCodeDataUrl;
    writeDb(db);

    res.json({
      verified: true,
      booking: { ...booking, movie, theatre, screen, show },
      payment: paymentRecord,
    });
  } catch (error) {
    next(error);
  }
}

async function getMyPayments(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const payments = await Payment.find({ user: req.user._id })
        .populate({
          path: 'booking',
          populate: [{ path: 'movie', select: 'title' }, { path: 'theatre', select: 'name' }],
        })
        .sort({ createdAt: -1 });
      return res.json({ payments });
    }

    const db = readDb();
    const payments = db.payments
      .filter((p) => p.user === req.user._id)
      .map((p) => {
        const b = db.bookings.find((item) => item._id === p.booking);
        const m = b ? db.movies.find((mv) => mv._id === b.movie) : null;
        const t = b ? db.theatres.find((th) => th._id === b.theatre) : null;
        return { ...p, booking: b ? { ...b, movie: m, theatre: t } : null };
      });
    res.json({ payments });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getMyPayments,
};
