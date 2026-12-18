const mongoose = require('mongoose');
const env = require('./env');

let isConnected = false;

async function connectDB() {
  if (!env.mongoUri) {
    console.warn(
      '[IMOVIES DB] MONGO_URI is not configured. Create backend/.env with MONGO_URI to save all data on MongoDB.'
    );
    return false;
  }

  try {
    const conn = await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 8000,
    });
    isConnected = true;
    console.log(`[IMOVIES DB] Connected to MongoDB: ${conn.connection.host} (db: ${conn.connection.name})`);
    return true;
  } catch (error) {
    isConnected = false;
    console.error(`[IMOVIES DB] MongoDB connection error: ${error.message}`);
    if (process.env.REQUIRE_MONGODB === 'true') {
      process.exit(1);
    }
    return false;
  }
}

function getDbStatus() {
  return {
    connected: isConnected && mongoose.connection.readyState === 1,
    readyState: mongoose.connection.readyState,
    configured: Boolean(env.mongoUri),
    host: isConnected ? mongoose.connection.host : null,
    dbName: isConnected ? mongoose.connection.name : null,
  };
}

module.exports = { connectDB, getDbStatus };
