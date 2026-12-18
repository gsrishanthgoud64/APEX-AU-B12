const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

module.exports = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'imovies-dev-secret-change-in-production',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  tmdbApiKey: process.env.TMDB_API_KEY || '',
  tmdbReadAccessToken: process.env.TMDB_READ_ACCESS_TOKEN || '',
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@imovies.in',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
};
