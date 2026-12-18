const express = require('express');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDbStatus } = require('../config/db');
const User = require('../models/User');
const { readDb } = require('../utils/localStore');
const {
  getShows,
  getShowById,
  createShow,
  lockSeats,
  releaseSeats,
} = require('../controllers/showController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

async function optionalUser(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, env.jwtSecret);
      if (getDbStatus().connected) {
        req.user = await User.findById(decoded.id).select('-password');
      } else {
        const db = readDb();
        req.user = db.users.find((u) => String(u._id) === String(decoded.id)) || null;
      }
    }
  } catch {
    req.user = null;
  }
  next();
}

router.get('/', getShows);
router.get('/:id', optionalUser, getShowById);
router.post('/', protect, adminOnly, createShow);
router.post('/:id/lock', protect, lockSeats);
router.post('/:id/release', protect, releaseSeats);

module.exports = router;
