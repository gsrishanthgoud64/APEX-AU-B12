const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const {
  getDefaultRowsLayout,
  DEFAULT_TELUGU_MOVIES,
  DEFAULT_THEATRES,
} = require('./seedData');

const DATA_DIR = path.resolve(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'imovies-db.json');

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

function buildSeatsList(screenId, rowsLayout, basePrices) {
  const seats = [];
  rowsLayout.forEach((row, rowIndex) => {
    const price = basePrices[row.category] || basePrices.standard || 180;
    const prefix = row.rowLabel.includes('-') ? `${row.rowLabel}-` : row.rowLabel;
    for (let num = 1; num <= row.seatCount; num += 1) {
      seats.push({
        _id: genId(),
        screen: screenId,
        rowLabel: row.rowLabel,
        seatNumber: num,
        seatCode: `${prefix}${num}`,
        category: row.category || 'standard',
        section: row.section || (row.rowLabel.startsWith('BAL') ? 'balcony' : 'lower'),
        price,
        position: { rowIndex, colIndex: num - 1 },
        isActive: true,
      });
    }
  });
  return seats;
}

function createInitialState() {
  const adminPasswordHash = bcrypt.hashSync(env.adminPassword || 'Admin@12345', 10);
  const customerPasswordHash = bcrypt.hashSync('Customer@12345', 10);

  const adminUser = {
    _id: genId(),
    name: 'IMOVIES Admin',
    email: env.adminEmail || 'admin@imovies.in',
    password: adminPasswordHash,
    phone: '+91 90000 00001',
    role: 'admin',
    city: 'Hyderabad',
    savedTheatres: [],
    preferences: { preferredLanguage: 'te-IN', notificationsEnabled: true },
    createdAt: new Date().toISOString(),
  };

  const customerUser = {
    _id: genId(),
    name: 'Sri Customer',
    email: 'customer@imovies.in',
    password: customerPasswordHash,
    phone: '+91 98765 43210',
    role: 'customer',
    city: 'Vijayawada',
    savedTheatres: [],
    preferences: { preferredLanguage: 'te-IN', notificationsEnabled: true },
    createdAt: new Date().toISOString(),
  };

  const movies = DEFAULT_TELUGU_MOVIES.map((m) => ({
    _id: genId(),
    ...m,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const theatres = DEFAULT_THEATRES.map((t) => ({
    _id: genId(),
    name: t.name,
    address: t.address,
    city: t.city,
    state: t.state,
    location: { type: 'Point', coordinates: [t.lng, t.lat] },
    imageUrl: '',
    rating: t.rating,
    amenities: t.amenities,
    isBookable: true,
    isActive: true,
    createdAt: new Date().toISOString(),
  }));

  const screens = [];
  let seats = [];
  const rowsLayout = getDefaultRowsLayout();
  const basePrices = { standard: 180, premium: 350, vip: 500 };

  theatres.forEach((t) => {
    const screenId = genId();
    const screenSeats = buildSeatsList(screenId, rowsLayout, basePrices);
    screens.push({
      _id: screenId,
      theatre: t._id,
      name: 'Screen 1 • Dolby Atmos & Balcony',
      screenType: 'Dolby Atmos',
      rowsLayout,
      basePrices,
      totalSeats: screenSeats.length,
      createdAt: new Date().toISOString(),
    });
    seats = seats.concat(screenSeats);
  });

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const shows = [];
  const showTimes = ['11:15 AM', '02:45 PM', '06:30 PM', '09:45 PM'];

  const runningMovies = movies.filter((m) => m.status !== 'upcoming');
  runningMovies.forEach((movie, mIdx) => {
    theatres.forEach((theatre, tIdx) => {
      const screen = screens[tIdx];
      [today, tomorrow].forEach((d) => {
        const timeSlot = showTimes[(mIdx + tIdx) % showTimes.length];
        shows.push({
          _id: genId(),
          movie: movie._id,
          theatre: theatre._id,
          screen: screen._id,
          showDate: d,
          showTime: timeSlot,
          language: movie.language,
          format: '3D Dolby',
          pricing: { standard: 180, premium: 350, vip: 500 },
          bookedSeats: [
            { seatCode: 'C6', booking: null, user: null },
            { seatCode: 'C7', booking: null, user: null },
            { seatCode: 'BAL-A-5', booking: null, user: null },
            { seatCode: 'BAL-A-6', booking: null, user: null },
          ],
          lockedSeats: [],
          status: 'scheduled',
          createdAt: new Date().toISOString(),
        });
      });
    });
  });

  return {
    users: [adminUser, customerUser],
    movies,
    theatres,
    screens,
    seats,
    shows,
    bookings: [],
    payments: [],
  };
}

function readDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

module.exports = {
  genId,
  buildSeatsList,
  readDb,
  writeDb,
};
