const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Movie = require('../models/Movie');
const Theatre = require('../models/Theatre');
const Screen = require('../models/Screen');
const Seat = require('../models/Seat');
const Show = require('../models/Show');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { generateSeatsForScreen } = require('./seatGenerator');
const {
  getDefaultRowsLayout,
  DEFAULT_TELUGU_MOVIES,
  DEFAULT_THEATRES,
} = require('./seedData');

const toOid = (id) =>
  id && mongoose.Types.ObjectId.isValid(id) ? new mongoose.Types.ObjectId(id) : id;

async function migrateLocalJsonIfPresent() {
  const localDbPath = path.resolve(__dirname, '..', 'data', 'imovies-db.json');
  if (!fs.existsSync(localDbPath)) return false;

  const raw = JSON.parse(fs.readFileSync(localDbPath, 'utf8'));
  if (!raw || !Array.isArray(raw.movies) || raw.movies.length === 0) return false;

  if (Array.isArray(raw.users) && raw.users.length > 0 && (await User.countDocuments()) === 0) {
    await User.collection.insertMany(
      raw.users.map((u) => ({
        ...u,
        _id: toOid(u._id),
        savedTheatres: (u.savedTheatres || []).map(toOid),
        createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  if (Array.isArray(raw.movies) && raw.movies.length > 0) {
    await Movie.collection.insertMany(
      raw.movies.map((m) => ({
        ...m,
        _id: toOid(m._id),
        createdBy: m.createdBy ? toOid(m.createdBy) : undefined,
        releaseDate: m.releaseDate ? new Date(m.releaseDate) : undefined,
        createdAt: m.createdAt ? new Date(m.createdAt) : new Date(),
        updatedAt: m.updatedAt ? new Date(m.updatedAt) : new Date(),
      }))
    );
  }

  if (Array.isArray(raw.theatres) && raw.theatres.length > 0) {
    await Theatre.collection.insertMany(
      raw.theatres.map((t) => ({
        ...t,
        _id: toOid(t._id),
        createdAt: t.createdAt ? new Date(t.createdAt) : new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  if (Array.isArray(raw.screens) && raw.screens.length > 0) {
    await Screen.collection.insertMany(
      raw.screens.map((sc) => ({
        ...sc,
        _id: toOid(sc._id),
        theatre: toOid(sc.theatre),
        createdAt: sc.createdAt ? new Date(sc.createdAt) : new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  if (Array.isArray(raw.seats) && raw.seats.length > 0) {
    await Seat.collection.insertMany(
      raw.seats.map((s) => ({
        ...s,
        _id: toOid(s._id),
        screen: toOid(s.screen),
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  if (Array.isArray(raw.shows) && raw.shows.length > 0) {
    await Show.collection.insertMany(
      raw.shows.map((sh) => ({
        ...sh,
        _id: toOid(sh._id),
        movie: toOid(sh.movie),
        theatre: toOid(sh.theatre),
        screen: toOid(sh.screen),
        bookedSeats: (sh.bookedSeats || []).map((b) => ({
          ...b,
          booking: b.booking ? toOid(b.booking) : undefined,
          user: b.user ? toOid(b.user) : undefined,
        })),
        lockedSeats: (sh.lockedSeats || []).map((l) => ({
          ...l,
          user: toOid(l.user),
          expiresAt: new Date(l.expiresAt),
        })),
        createdAt: sh.createdAt ? new Date(sh.createdAt) : new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  if (Array.isArray(raw.bookings) && raw.bookings.length > 0) {
    await Booking.collection.insertMany(
      raw.bookings.map((bk) => ({
        ...bk,
        _id: toOid(bk._id),
        user: toOid(bk.user),
        show: toOid(bk.show),
        movie: toOid(bk.movie),
        theatre: toOid(bk.theatre),
        screen: toOid(bk.screen),
        lockExpiresAt: bk.lockExpiresAt ? new Date(bk.lockExpiresAt) : undefined,
        createdAt: bk.createdAt ? new Date(bk.createdAt) : new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  if (Array.isArray(raw.payments) && raw.payments.length > 0) {
    await Payment.collection.insertMany(
      raw.payments.map((p) => ({
        ...p,
        _id: toOid(p._id),
        booking: toOid(p.booking),
        user: toOid(p.user),
        verifiedAt: p.verifiedAt ? new Date(p.verifiedAt) : undefined,
        createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
        updatedAt: new Date(),
      }))
    );
  }

  console.log('[IMOVIES DB] Migrated local JSON data into MongoDB collections successfully.');
  return true;
}

async function seedMongoIfEmpty() {
  const adminExists = await User.findOne({ email: env.adminEmail });
  if (!adminExists && (await User.countDocuments()) === 0) {
    const migrated = await migrateLocalJsonIfPresent();
    if (migrated) return;
  }

  if (!adminExists) {
    await User.create({
      name: 'IMOVIES Admin',
      email: env.adminEmail,
      password: env.adminPassword || 'Admin@12345',
      role: 'admin',
      city: 'Hyderabad',
    });
  }

  const movieCount = await Movie.countDocuments();
  if (movieCount > 0) return;

  const migrated = await migrateLocalJsonIfPresent();
  if (migrated) return;

  const insertedMovies = await Movie.insertMany(DEFAULT_TELUGU_MOVIES);
  const insertedTheatres = await Theatre.insertMany(
    DEFAULT_THEATRES.map((t) => ({
      name: t.name,
      address: t.address,
      city: t.city,
      state: t.state,
      location: { type: 'Point', coordinates: [t.lng, t.lat] },
      rating: t.rating,
      amenities: t.amenities,
      isBookable: true,
      isActive: true,
    }))
  );

  const rowsLayout = getDefaultRowsLayout();
  const basePrices = { standard: 180, premium: 350, vip: 500 };
  const screens = [];

  for (const t of insertedTheatres) {
    const screen = await Screen.create({
      theatre: t._id,
      name: 'Screen 1 • Dolby Atmos & Balcony',
      screenType: 'Dolby Atmos',
      rowsLayout,
      basePrices,
    });
    await generateSeatsForScreen(screen);
    screens.push(screen);
  }

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const showTimes = ['11:15 AM', '02:45 PM', '06:30 PM', '09:45 PM'];
  const running = insertedMovies.filter((m) => m.status !== 'upcoming');

  const showsToCreate = [];
  running.forEach((m, mIdx) => {
    insertedTheatres.forEach((t, tIdx) => {
      [today, tomorrow].forEach((d) => {
        showsToCreate.push({
          movie: m._id,
          theatre: t._id,
          screen: screens[tIdx]._id,
          showDate: d,
          showTime: showTimes[(mIdx + tIdx) % showTimes.length],
          language: m.language,
          format: '3D Dolby',
          pricing: basePrices,
          bookedSeats: [
            { seatCode: 'C8' },
            { seatCode: 'C9' },
            { seatCode: 'BAL-A-9' },
            { seatCode: 'BAL-A-10' },
          ],
        });
      });
    });
  });

  await Show.insertMany(showsToCreate);
  console.log('[IMOVIES DB] Seeded current Telugu movies, theatres, Balcony screens, and showtimes in MongoDB.');
}

if (require.main === module) {
  connectDB()
    .then(async (ok) => {
      if (!ok) {
        console.error('Failed to connect to MongoDB. Set MONGO_URI in backend/.env first.');
        process.exit(1);
      }
      await seedMongoIfEmpty();
      console.log('MongoDB seed/migration complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = { seedMongoIfEmpty, migrateLocalJsonIfPresent };
