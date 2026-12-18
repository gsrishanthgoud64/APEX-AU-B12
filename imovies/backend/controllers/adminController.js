const crypto = require('crypto');
const env = require('../config/env');
const { getDbStatus } = require('../config/db');
const User = require('../models/User');
const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const Show = require('../models/Show');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { readDb, writeDb } = require('../utils/localStore');

async function getDashboardStats(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const [
        totalUsers,
        totalMovies,
        totalTheatres,
        totalBookings,
        confirmedBookings,
        revenueAgg,
        popularMovies,
        dailyRevenueTrend,
        showsForOccupancy,
        recentBookings,
      ] = await Promise.all([
        User.countDocuments(),
        Movie.countDocuments(),
        Theatre.countDocuments(),
        Booking.countDocuments(),
        Booking.countDocuments({ bookingStatus: 'confirmed' }),
        Payment.aggregate([
          { $match: { status: 'verified' } },
          { $group: { _id: null, totalRevenue: { $sum: '$amount' } } },
        ]),
        Booking.aggregate([
          { $match: { bookingStatus: 'confirmed' } },
          {
            $group: {
              _id: '$movie',
              bookingsCount: { $sum: 1 },
              ticketsSold: { $sum: { $size: '$seats' } },
              revenue: { $sum: '$totalAmount' },
            },
          },
          { $sort: { ticketsSold: -1 } },
          { $limit: 5 },
          {
            $lookup: {
              from: 'movies',
              localField: '_id',
              foreignField: '_id',
              as: 'movie',
            },
          },
          { $unwind: { path: '$movie', preserveNullAndEmptyArrays: true } },
        ]),
        Booking.aggregate([
          { $match: { bookingStatus: 'confirmed' } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              bookings: { $sum: 1 },
              revenue: { $sum: '$totalAmount' },
            },
          },
          { $sort: { _id: -1 } },
          { $limit: 7 },
        ]),
        Show.find({ status: 'scheduled' })
          .populate('theatre', 'name')
          .populate('screen', 'totalSeats')
          .limit(20),
        Booking.find()
          .populate('user', 'name email')
          .populate('movie', 'title')
          .populate('theatre', 'name')
          .sort({ createdAt: -1 })
          .limit(10),
      ]);

      const totalRevenue = revenueAgg[0]?.totalRevenue || 0;
      const theatreOccupancy = showsForOccupancy.map((show) => {
        const capacity = show.screen?.totalSeats || 256;
        const booked = show.bookedSeats?.length || 0;
        return {
          showId: show._id,
          theatreName: show.theatre?.name || 'Theatre',
          showDate: show.showDate,
          showTime: show.showTime,
          booked,
          capacity,
          occupancyPct: Math.round((booked / capacity) * 100),
        };
      });

      return res.json({
        stats: {
          totalUsers,
          totalMovies,
          totalTheatres,
          totalBookings,
          confirmedBookings,
          totalRevenue,
        },
        popularMovies,
        dailyRevenueTrend,
        theatreOccupancy,
        recentBookings,
      });
    }

    const db = readDb();
    const confirmedList = db.bookings.filter((b) => b.bookingStatus === 'confirmed');
    const totalRevenue = db.payments
      .filter((p) => p.status === 'verified')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const movieStatsMap = new Map();
    confirmedList.forEach((b) => {
      const cur = movieStatsMap.get(b.movie) || {
        _id: b.movie,
        bookingsCount: 0,
        ticketsSold: 0,
        revenue: 0,
        movie: db.movies.find((m) => m._id === b.movie) || null,
      };
      cur.bookingsCount += 1;
      cur.ticketsSold += b.seats?.length || 0;
      cur.revenue += b.totalAmount || 0;
      movieStatsMap.set(b.movie, cur);
    });
    const popularMovies = Array.from(movieStatsMap.values())
      .sort((a, b) => b.ticketsSold - a.ticketsSold)
      .slice(0, 5);

    const theatreOccupancy = db.shows.slice(0, 12).map((s) => {
      const th = db.theatres.find((t) => t._id === s.theatre);
      const sc = db.screens.find((scr) => scr._id === s.screen);
      const capacity = sc?.totalSeats || 256;
      const booked = s.bookedSeats?.length || 0;
      return {
        showId: s._id,
        theatreName: th?.name || 'Theatre',
        showDate: s.showDate,
        showTime: s.showTime,
        booked,
        capacity,
        occupancyPct: Math.round((booked / capacity) * 100),
      };
    });

    res.json({
      stats: {
        totalUsers: db.users.length,
        totalMovies: db.movies.length,
        totalTheatres: db.theatres.length,
        totalBookings: db.bookings.length,
        confirmedBookings: confirmedList.length,
        totalRevenue,
      },
      popularMovies,
      theatreOccupancy,
      recentBookings: db.bookings.slice(0, 10),
    });
  } catch (error) {
    next(error);
  }
}

async function getAllUsers(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const users = await User.find().select('-password').sort({ createdAt: -1 });
      return res.json({ users });
    }
    const db = readDb();
    const users = db.users.map(({ password: _pw, ...u }) => u);
    res.json({ users });
  } catch (error) {
    next(error);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body;
    if (!['customer', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role.' });
    }
    if (getDbStatus().connected) {
      const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select(
        '-password'
      );
      if (!user) return res.status(404).json({ message: 'User not found.' });
      return res.json({ user });
    }
    const db = readDb();
    const user = db.users.find((u) => u._id === req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    user.role = role;
    writeDb(db);
    const { password: _pw, ...safe } = user;
    res.json({ user: safe });
  } catch (error) {
    next(error);
  }
}

async function getAllBookings(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const bookings = await Booking.find()
        .populate('user', 'name email')
        .populate('movie', 'title')
        .populate('theatre', 'name city')
        .populate('show', 'showDate showTime')
        .sort({ createdAt: -1 })
        .limit(100);
      return res.json({ bookings });
    }

    const db = readDb();
    const bookings = db.bookings.slice(0, 100).map((b) => ({
      ...b,
      user: db.users.find((u) => u._id === b.user) || null,
      movie: db.movies.find((m) => m._id === b.movie) || null,
      theatre: db.theatres.find((t) => t._id === b.theatre) || null,
      show: db.shows.find((s) => s._id === b.show) || null,
    }));
    res.json({ bookings });
  } catch (error) {
    next(error);
  }
}

async function getAllPayments(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const payments = await Payment.find()
        .populate('user', 'name email')
        .populate('booking', 'bookingCode totalAmount')
        .sort({ createdAt: -1 })
        .limit(100);
      return res.json({ payments });
    }

    const db = readDb();
    const payments = db.payments.slice(0, 100).map((p) => ({
      ...p,
      user: db.users.find((u) => u._id === p.user) || null,
      booking: db.bookings.find((b) => b._id === p.booking) || null,
    }));
    res.json({ payments });
  } catch (error) {
    next(error);
  }
}

async function verifyTicket(req, res, next) {
  try {
    const rawInput = String(req.body.codeOrPayload || '').trim();
    if (!rawInput) {
      return res.status(400).json({ message: 'Provide a Booking Code or scanned QR JSON payload.' });
    }

    let bookingCode = rawInput;
    let parsedQr = null;
    if (rawInput.startsWith('{')) {
      try {
        parsedQr = JSON.parse(rawInput);
        bookingCode = parsedQr.bookingCode || '';
      } catch {
        return res.status(400).json({ valid: false, message: 'Malformed QR JSON payload.' });
      }
    }

    let booking = null;
    if (getDbStatus().connected) {
      booking = await Booking.findOne({ bookingCode: bookingCode.toUpperCase() })
        .populate('user', 'name email')
        .populate('movie', 'title language')
        .populate('theatre', 'name city')
        .populate('screen', 'name')
        .populate('show', 'showDate showTime');
    } else {
      const db = readDb();
      const raw = db.bookings.find(
        (b) => b.bookingCode.toUpperCase() === bookingCode.toUpperCase()
      );
      if (raw) {
        booking = {
          ...raw,
          user: db.users.find((u) => u._id === raw.user) || null,
          movie: db.movies.find((m) => m._id === raw.movie) || null,
          theatre: db.theatres.find((t) => t._id === raw.theatre) || null,
          screen: db.screens.find((sc) => sc._id === raw.screen) || null,
          show: db.shows.find((s) => s._id === raw.show) || null,
        };
      }
    }

    if (!booking) {
      return res.status(404).json({ valid: false, message: 'Ticket not found.' });
    }

    let checksumValid = true;
    if (parsedQr?.checksum) {
      const seatList = (booking.seats || []).map((s) => s.seatCode).join(',');
      const expected = crypto
        .createHmac('sha256', env.jwtSecret)
        .update(`${booking.bookingCode}|${booking.show?._id || booking.show}|${seatList}`)
        .digest('hex')
        .slice(0, 16);
      checksumValid = parsedQr.checksum === expected;
    }

    const valid =
      checksumValid &&
      booking.bookingStatus === 'confirmed' &&
      booking.paymentStatus === 'paid';

    res.json({
      valid,
      checksumValid,
      message: valid
        ? 'Ticket is VALID and confirmed for cinema entry.'
        : `Ticket is NOT valid for entry (status: ${booking.bookingStatus}, payment: ${booking.paymentStatus}).`,
      booking,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardStats,
  getAllUsers,
  updateUserRole,
  getAllBookings,
  getAllPayments,
  verifyTicket,
};
