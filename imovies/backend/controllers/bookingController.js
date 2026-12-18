const crypto = require('crypto');
const { getDbStatus } = require('../config/db');
const Booking = require('../models/Booking');
const Show = require('../models/Show');
const Seat = require('../models/Seat');
const { pruneExpiredLocks, LOCK_TTL_MINUTES } = require('./showController');
const { buildBookingPdfBuffer } = require('../utils/pdfTicket');
const { genId, readDb, writeDb } = require('../utils/localStore');

function calculateFees(seatDocs, showPricing) {
  let ticketSubtotal = 0;
  const seats = seatDocs.map((s) => {
    const price = showPricing?.[s.category] ?? s.price;
    ticketSubtotal += price;
    return {
      seatCode: s.seatCode,
      rowLabel: s.rowLabel,
      seatNumber: s.seatNumber,
      category: s.category,
      section: s.section || (s.rowLabel?.startsWith('BAL') ? 'balcony' : 'lower'),
      price,
    };
  });

  const convenienceFee = Math.round(seats.length * 25);
  const taxes = Math.round((ticketSubtotal + convenienceFee) * 0.18);
  const totalAmount = ticketSubtotal + convenienceFee + taxes;

  return { seats, ticketSubtotal, convenienceFee, taxes, totalAmount };
}

function hydrateLocalBooking(db, b) {
  return {
    ...b,
    movie: db.movies.find((m) => m._id === b.movie) || null,
    theatre: db.theatres.find((t) => t._id === b.theatre) || null,
    screen: db.screens.find((sc) => sc._id === b.screen) || null,
    show: db.shows.find((s) => s._id === b.show) || null,
  };
}

async function createBooking(req, res, next) {
  try {
    const { showId, seatCodes } = req.body;
    if (!showId || !Array.isArray(seatCodes) || seatCodes.length === 0) {
      return res.status(400).json({ message: 'showId and seatCodes array are required.' });
    }
    if (seatCodes.length > 10) {
      return res.status(400).json({ message: 'You can book up to 10 seats per transaction.' });
    }

    await pruneExpiredLocks(showId);

    const now = new Date();
    const lockExpiresAt = new Date(now.getTime() + LOCK_TTL_MINUTES * 60 * 1000);
    const lockToken = crypto.randomBytes(16).toString('hex');
    const bookingCode = `IMV-${Date.now().toString(36).toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    if (getDbStatus().connected) {
      const show = await Show.findById(showId).populate('screen');
      if (!show || show.status !== 'scheduled') {
        return res.status(404).json({ message: 'Scheduled show not found.' });
      }
      const seatDocs = await Seat.find({
        screen: show.screen._id,
        seatCode: { $in: seatCodes },
        isActive: true,
      });
      if (seatDocs.length !== seatCodes.length) {
        return res.status(400).json({ message: 'One or more selected seats do not exist.' });
      }

      await Show.updateOne({ _id: showId }, { $pull: { lockedSeats: { user: req.user._id } } });
      const newLocks = seatCodes.map((seatCode) => ({
        seatCode,
        user: req.user._id,
        lockToken,
        expiresAt: lockExpiresAt,
      }));
      const lockedShow = await Show.findOneAndUpdate(
        {
          _id: showId,
          status: 'scheduled',
          'bookedSeats.seatCode': { $nin: seatCodes },
          lockedSeats: {
            $not: {
              $elemMatch: {
                seatCode: { $in: seatCodes },
                user: { $ne: req.user._id },
                expiresAt: { $gt: now },
              },
            },
          },
        },
        { $push: { lockedSeats: { $each: newLocks } } },
        { new: true }
      );
      if (!lockedShow) {
        return res.status(409).json({
          message: 'Selected seats are no longer available. Please choose other seats.',
        });
      }

      const pricing = show.pricing || show.screen.basePrices;
      const { seats, ticketSubtotal, convenienceFee, taxes, totalAmount } = calculateFees(
        seatDocs,
        pricing
      );

      const booking = await Booking.create({
        bookingCode,
        user: req.user._id,
        show: show._id,
        movie: show.movie,
        theatre: show.theatre,
        screen: show.screen._id,
        seats,
        ticketSubtotal,
        convenienceFee,
        taxes,
        totalAmount,
        currency: 'INR',
        lockToken,
        lockExpiresAt,
        paymentStatus: 'pending',
        bookingStatus: 'pending',
      });

      const populated = await Booking.findById(booking._id)
        .populate('movie')
        .populate('theatre')
        .populate('screen')
        .populate('show');
      return res.status(201).json({ booking: populated });
    }

    const db = readDb();
    const show = db.shows.find((s) => s._id === showId && s.status === 'scheduled');
    if (!show) return res.status(404).json({ message: 'Scheduled show not found.' });
    const screen = db.screens.find((sc) => sc._id === show.screen);
    const seatDocs = db.seats.filter(
      (s) => s.screen === show.screen && seatCodes.includes(s.seatCode) && s.isActive !== false
    );
    if (seatDocs.length !== seatCodes.length) {
      return res.status(400).json({ message: 'One or more selected seats do not exist.' });
    }

    const booked = new Set((show.bookedSeats || []).map((b) => b.seatCode));
    const conflict = seatCodes.some(
      (code) =>
        booked.has(code) ||
        (show.lockedSeats || []).some(
          (l) => l.seatCode === code && l.user !== req.user._id && new Date(l.expiresAt) > now
        )
    );
    if (conflict) {
      return res.status(409).json({
        message: 'Selected seats are no longer available. Please choose other seats.',
      });
    }

    show.lockedSeats = (show.lockedSeats || []).filter((l) => l.user !== req.user._id);
    seatCodes.forEach((seatCode) => {
      show.lockedSeats.push({
        seatCode,
        user: req.user._id,
        lockToken,
        expiresAt: lockExpiresAt.toISOString(),
      });
    });

    const pricing = show.pricing || screen?.basePrices;
    const { seats, ticketSubtotal, convenienceFee, taxes, totalAmount } = calculateFees(
      seatDocs,
      pricing
    );

    const booking = {
      _id: genId(),
      bookingCode,
      user: req.user._id,
      show: show._id,
      movie: show.movie,
      theatre: show.theatre,
      screen: show.screen,
      seats,
      ticketSubtotal,
      convenienceFee,
      taxes,
      totalAmount,
      currency: 'INR',
      lockToken,
      lockExpiresAt: lockExpiresAt.toISOString(),
      paymentStatus: 'pending',
      bookingStatus: 'pending',
      qrCodeDataUrl: '',
      qrPayload: '',
      createdAt: new Date().toISOString(),
    };
    db.bookings.unshift(booking);
    writeDb(db);

    res.status(201).json({ booking: hydrateLocalBooking(db, booking) });
  } catch (error) {
    next(error);
  }
}

async function getMyBookings(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const bookings = await Booking.find({ user: req.user._id })
        .populate('movie')
        .populate('theatre')
        .populate('screen')
        .populate('show')
        .sort({ createdAt: -1 });
      return res.json({ bookings });
    }

    const db = readDb();
    const bookings = db.bookings
      .filter((b) => b.user === req.user._id)
      .map((b) => hydrateLocalBooking(db, b));
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

async function loadAuthorizedBooking(bookingId, reqUser) {
  let booking;
  if (getDbStatus().connected) {
    booking = await Booking.findById(bookingId)
      .populate('movie')
      .populate('theatre')
      .populate('screen')
      .populate('show')
      .populate('user', 'name email phone');
    if (!booking) return { error: { status: 404, message: 'Booking not found.' } };
    const isOwner = String(booking.user._id) === String(reqUser._id);
    if (!isOwner && reqUser.role !== 'admin') {
      return { error: { status: 403, message: 'Forbidden: cannot access another user booking.' } };
    }
    return { booking };
  }

  const db = readDb();
  const raw = db.bookings.find((b) => b._id === bookingId);
  if (!raw) return { error: { status: 404, message: 'Booking not found.' } };
  const isOwner = String(raw.user) === String(reqUser._id);
  if (!isOwner && reqUser.role !== 'admin') {
    return { error: { status: 403, message: 'Forbidden: cannot access another user booking.' } };
  }
  return { booking: hydrateLocalBooking(db, raw) };
}

async function getBookingById(req, res, next) {
  try {
    const result = await loadAuthorizedBooking(req.params.id, req.user);
    if (result.error) return res.status(result.error.status).json({ message: result.error.message });
    res.json({ booking: result.booking });
  } catch (error) {
    next(error);
  }
}

async function downloadBookingPdf(req, res, next) {
  try {
    const result = await loadAuthorizedBooking(req.params.id, req.user);
    if (result.error) return res.status(result.error.status).json({ message: result.error.message });
    const booking = result.booking;

    const pdfBuffer = await buildBookingPdfBuffer(booking);
    const filename = `IMOVIES-Ticket-${booking.bookingCode}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
}

async function cancelBooking(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const booking = await Booking.findById(req.params.id);
      if (!booking) return res.status(404).json({ message: 'Booking not found.' });
      const isOwner = String(booking.user) === String(req.user._id);
      if (!isOwner && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden: cannot cancel another user booking.' });
      }
      if (booking.bookingStatus === 'cancelled') {
        return res.status(400).json({ message: 'Booking is already cancelled.' });
      }
      const seatCodes = booking.seats.map((s) => s.seatCode);
      await Show.updateOne(
        { _id: booking.show },
        {
          $pull: {
            bookedSeats: { booking: booking._id },
            lockedSeats: { seatCode: { $in: seatCodes }, user: booking.user },
          },
        }
      );
      booking.bookingStatus = 'cancelled';
      if (booking.paymentStatus === 'paid') booking.paymentStatus = 'refunded';
      booking.cancelledAt = new Date();
      await booking.save();
      return res.json({ booking, message: 'Booking cancelled and seats released.' });
    }

    const db = readDb();
    const booking = db.bookings.find((b) => b._id === req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (booking.user !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Forbidden: cannot cancel another user booking.' });
    }
    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled.' });
    }
    const show = db.shows.find((s) => s._id === booking.show);
    if (show) {
      const seatCodes = new Set(booking.seats.map((s) => s.seatCode));
      show.bookedSeats = (show.bookedSeats || []).filter((b) => b.booking !== booking._id);
      show.lockedSeats = (show.lockedSeats || []).filter(
        (l) => !(seatCodes.has(l.seatCode) && l.user === booking.user)
      );
    }
    booking.bookingStatus = 'cancelled';
    if (booking.paymentStatus === 'paid') booking.paymentStatus = 'refunded';
    booking.cancelledAt = new Date().toISOString();
    writeDb(db);
    res.json({ booking, message: 'Booking cancelled and seats released.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  downloadBookingPdf,
  cancelBooking,
};
