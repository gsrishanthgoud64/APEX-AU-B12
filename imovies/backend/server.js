const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { connectDB, getDbStatus } = require('./config/db');
const { uploadRoot } = require('./middleware/uploadMiddleware');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { isTmdbConfigured } = require('./utils/tmdbClient');
const { isGoogleMapsConfigured } = require('./utils/googlePlaces');
const { isRazorpayConfigured } = require('./utils/razorpayClient');
const { readDb } = require('./utils/localStore');
const { seedMongoIfEmpty } = require('./utils/seedMongo');

const authRoutes = require('./routes/authRoutes');
const movieRoutes = require('./routes/movieRoutes');
const theatreRoutes = require('./routes/theatreRoutes');
const showRoutes = require('./routes/showRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const allowedOrigins = new Set([
  env.clientUrl,
  'http://localhost:5000',
  'http://127.0.0.1:5000',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'http://localhost:5173',
]);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.has(origin)) {
        return cb(null, true);
      }
      return cb(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

app.use('/uploads', express.static(uploadRoot));

app.get('/api/health', (req, res) => {
  const db = getDbStatus();
  res.json({
    service: 'IMOVIES API',
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: {
      ...db,
      mode: db.connected ? 'mongodb_atlas' : 'local_json_store',
    },
    integrations: {
      tmdb: isTmdbConfigured(),
      googleMaps: isGoogleMapsConfigured(),
      razorpay: isRazorpayConfigured(),
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/theatres', theatreRoutes);
app.use('/api/shows', showRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

const fs = require('fs');
const frontendRoot = path.resolve(__dirname, '..', 'frontend');
const frontendDist = path.join(frontendRoot, 'dist');
app.use('/videos', express.static(path.join(frontendRoot, 'videos')));
app.use('/videos', express.static(path.join(frontendRoot, 'public', 'videos')));

if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/videos')) {
      return next();
    }
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
} else {
  app.use(express.static(frontendRoot));
}

app.use('/api', notFound);
app.use(errorHandler);

connectDB().then(async (connected) => {
  if (connected) {
    await seedMongoIfEmpty().catch((err) => console.error('[IMOVIES Seed]', err.message));
  } else {
    readDb();
    console.log(
      '[IMOVIES] Running with local JSON store (backend/data/imovies-db.json) seeded with current Telugu movies & Balcony 3D screens. Set MONGO_URI in backend/.env to switch to MongoDB Atlas.'
    );
  }

  app.listen(env.port, () => {
    console.log(`[IMOVIES] Server + Frontend running at http://localhost:${env.port}`);
  });
});

module.exports = app;
