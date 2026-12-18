const crypto = require('crypto');
const { getDbStatus } = require('../config/db');
const Show = require('../models/Show');
const Seat = require('../models/Seat');
const Movie = require('../models/Movie');
const { genId, readDb, writeDb } = require('../utils/localStore');

const LOCK_TTL_MINUTES = 10;

async function pruneExpiredLocks(showId) {
  const now = new Date();
  if (getDbStatus().connected) {
    await Show.updateOne({ _id: showId }, { $pull: { lockedSeats: { expiresAt: { $lte: now } } } });
    return;
  }
  const db = readDb();
  const show = db.shows.find((s) => s._id === showId);
  if (show) {
    show.lockedSeats = (show.lockedSeats || []).filter((l) => new Date(l.expiresAt) > now);
    writeDb(db);
  }
}

async function getShows(req, res, next) {
  try {
    const { movieId, tmdbId, theatreId, date, city } = req.query;

    if (getDbStatus().connected) {
      const filter = { status: 'scheduled' };
      if (movieId) filter.movie = movieId;
      if (tmdbId) {
        const movieDoc = await Movie.findOne({ tmdbId: Number(tmdbId) });
        if (!movieDoc) return res.json({ shows: [] });
        filter.movie = movieDoc._id;
      }
      if (theatreId) filter.theatre = theatreId;
      if (date) filter.showDate = date;
      let shows = await Show.find(filter)
        .populate('movie')
        .populate('theatre')
        .populate('screen')
        .sort({ showDate: 1, showTime: 1 });
      if (city) {
        const cLow = city.toLowerCase();
        shows = shows.filter((s) => s.theatre?.city?.toLowerCase().includes(cLow));
      }
      return res.json({ shows });
    }

    const db = readDb();
    let shows = db.shows.filter((s) => s.status === 'scheduled');
    if (movieId) shows = shows.filter((s) => s.movie === movieId);
    if (theatreId) shows = shows.filter((s) => s.theatre === theatreId);
    if (date) shows = shows.filter((s) => s.showDate === date);

    shows = shows.map((s) => ({
      ...s,
      movie: db.movies.find((m) => m._id === s.movie) || null,
      theatre: db.theatres.find((t) => t._id === s.theatre) || null,
      screen: db.screens.find((sc) => sc._id === s.screen) || null,
    }));

    if (city) {
      const cLow = city.toLowerCase();
      shows = shows.filter((s) => (s.theatre?.city || '').toLowerCase().includes(cLow));
    }

    res.json({ shows });
  } catch (error) {
    next(error);
  }
}

async function getShowById(req, res, next) {
  try {
    const { id } = req.params;
    await pruneExpiredLocks(id);

    let show;
    let seats;

    if (getDbStatus().connected) {
      show = await Show.findById(id).populate('movie').populate('theatre').populate('screen');
      if (!show) return res.status(404).json({ message: 'Show not found.' });
      seats = await Seat.find({ screen: show.screen._id, isActive: true }).sort({
        'position.rowIndex': 1,
        seatNumber: 1,
      });
    } else {
      const db = readDb();
      const rawShow = db.shows.find((s) => s._id === id);
      if (!rawShow) return res.status(404).json({ message: 'Show not found.' });
      show = {
        ...rawShow,
        movie: db.movies.find((m) => m._id === rawShow.movie) || null,
        theatre: db.theatres.find((t) => t._id === rawShow.theatre) || null,
        screen: db.screens.find((sc) => sc._id === rawShow.screen) || null,
      };
      seats = db.seats
        .filter((s) => s.screen === rawShow.screen && s.isActive !== false)
        .sort((a, b) => (a.position?.rowIndex || 0) - (b.position?.rowIndex || 0) || a.seatNumber - b.seatNumber);
    }

    const bookedSet = new Set((show.bookedSeats || []).map((b) => b.seatCode));
    const now = new Date();
    const lockMap = new Map();
    (show.lockedSeats || []).forEach((l) => {
      if (new Date(l.expiresAt) > now) lockMap.set(l.seatCode, l);
    });

    const requesterId = req.user ? String(req.user._id) : null;
    const pricing = show.pricing || show.screen?.basePrices;

    const seatInventory = seats.map((seat) => {
      const price = pricing?.[seat.category] ?? seat.price;
      let status = 'available';
      if (bookedSet.has(seat.seatCode)) {
        status = 'occupied';
      } else if (lockMap.has(seat.seatCode)) {
        const lock = lockMap.get(seat.seatCode);
        status = requesterId && String(lock.user) === requesterId ? 'locked_by_me' : 'occupied';
      }
      return {
        _id: seat._id,
        seatCode: seat.seatCode,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        category: seat.category,
        section: seat.section || (seat.rowLabel?.startsWith('BAL') ? 'balcony' : 'lower'),
        price,
        position: seat.position,
        status,
      };
    });

    res.json({ show, seats: seatInventory, lockTtlMinutes: LOCK_TTL_MINUTES });
  } catch (error) {
    next(error);
  }
}

async function createShow(req, res, next) {
  try {
    const { movie, theatre, screen, showDate, showTime, language, format, pricing } = req.body;
    if (!movie || !theatre || !screen || !showDate || !showTime) {
      return res
        .status(400)
        .json({ message: 'movie, theatre, screen, showDate, and showTime are required.' });
    }

    if (getDbStatus().connected) {
      const show = await Show.create({
        movie,
        theatre,
        screen,
        showDate,
        showTime,
        language: language || 'Telugu',
        format: format || '3D Dolby',
        pricing: pricing || { standard: 180, premium: 350, vip: 500 },
      });
      const populated = await Show.findById(show._id)
        .populate('movie')
        .populate('theatre')
        .populate('screen');
      return res.status(201).json({ show: populated });
    }

    const db = readDb();
    const show = {
      _id: genId(),
      movie,
      theatre,
      screen,
      showDate,
      showTime,
      language: language || 'Telugu',
      format: format || '3D Dolby',
      pricing: pricing || { standard: 180, premium: 350, vip: 500 },
      bookedSeats: [],
      lockedSeats: [],
      status: 'scheduled',
      createdAt: new Date().toISOString(),
    };
    db.shows.push(show);
    writeDb(db);
    res.status(201).json({
      show: {
        ...show,
        movie: db.movies.find((m) => m._id === movie) || null,
        theatre: db.theatres.find((t) => t._id === theatre) || null,
        screen: db.screens.find((sc) => sc._id === screen) || null,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function lockSeats(req, res, next) {
  try {
    const { id } = req.params;
    const { seatCodes } = req.body;
    if (!Array.isArray(seatCodes) || seatCodes.length === 0) {
      return res.status(400).json({ message: 'Provide at least one seatCode to lock.' });
    }

    await pruneExpiredLocks(id);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LOCK_TTL_MINUTES * 60 * 1000);
    const lockToken = crypto.randomBytes(16).toString('hex');

    if (getDbStatus().connected) {
      await Show.updateOne({ _id: id }, { $pull: { lockedSeats: { user: req.user._id } } });
      const newLocks = seatCodes.map((seatCode) => ({
        seatCode,
        user: req.user._id,
        lockToken,
        expiresAt,
      }));
      const updated = await Show.findOneAndUpdate(
        {
          _id: id,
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
      if (!updated) {
        return res.status(409).json({
          message: 'One or more selected seats are already booked or locked by another customer.',
        });
      }
      return res.json({ lockToken, expiresAt, lockedSeats: seatCodes });
    }

    const db = readDb();
    const show = db.shows.find((s) => s._id === id);
    if (!show) return res.status(404).json({ message: 'Show not found.' });

    const booked = new Set((show.bookedSeats || []).map((b) => b.seatCode));
    const conflict = seatCodes.some(
      (code) =>
        booked.has(code) ||
        (show.lockedSeats || []).some(
          (l) => l.seatCode === code && l.user !== req.user._id && new Date(l.expiresAt) > now
        )
    );
    if (conflict) {
      return res.status(409).json({ message: 'Selected seats are already booked or locked.' });
    }

    show.lockedSeats = (show.lockedSeats || []).filter((l) => l.user !== req.user._id);
    seatCodes.forEach((seatCode) => {
      show.lockedSeats.push({
        seatCode,
        user: req.user._id,
        lockToken,
        expiresAt: expiresAt.toISOString(),
      });
    });
    writeDb(db);
    res.json({ lockToken, expiresAt, lockedSeats: seatCodes });
  } catch (error) {
    next(error);
  }
}

async function releaseSeats(req, res, next) {
  try {
    const { id } = req.params;
    if (getDbStatus().connected) {
      await Show.updateOne({ _id: id }, { $pull: { lockedSeats: { user: req.user._id } } });
      return res.json({ message: 'Seat locks released.' });
    }
    const db = readDb();
    const show = db.shows.find((s) => s._id === id);
    if (show) {
      show.lockedSeats = (show.lockedSeats || []).filter((l) => l.user !== req.user._id);
      writeDb(db);
    }
    res.json({ message: 'Seat locks released.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  pruneExpiredLocks,
  getShows,
  getShowById,
  createShow,
  lockSeats,
  releaseSeats,
  LOCK_TTL_MINUTES,
};
