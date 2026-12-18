const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getDbStatus } = require('../config/db');
const User = require('../models/User');
const { readDb } = require('../utils/localStore');

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized: missing Bearer token' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.jwtSecret);

    if (getDbStatus().connected) {
      const user = await User.findById(decoded.id).select('-password');
      if (!user) {
        return res.status(401).json({ message: 'Not authorized: user account not found' });
      }
      req.user = user;
    } else {
      const db = readDb();
      const user = db.users.find((u) => String(u._id) === String(decoded.id));
      if (!user) {
        return res.status(401).json({ message: 'Not authorized: user account not found' });
      }
      const { password: _pw, ...safeUser } = user;
      req.user = safeUser;
    }

    next();
  } catch {
    return res.status(401).json({ message: 'Not authorized: invalid or expired token' });
  }
}

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden: administrator privileges required' });
  }
  next();
}

module.exports = { protect, adminOnly };
