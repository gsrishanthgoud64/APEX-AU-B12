const bcrypt = require('bcryptjs');
const { getDbStatus } = require('../config/db');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { genId, readDb, writeDb } = require('../utils/localStore');

async function register(req, res, next) {
  try {
    const { name, email, password, phone, city } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const normalizedEmail = String(email).toLowerCase().trim();

    if (getDbStatus().connected) {
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return res.status(409).json({ message: 'An account with this email already exists.' });
      }
      const user = await User.create({
        name,
        email: normalizedEmail,
        password,
        phone: phone || '',
        city: city || '',
        role: 'customer',
      });
      const token = generateToken(user);
      return res.status(201).json({
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          city: user.city,
          role: user.role,
          savedTheatres: user.savedTheatres,
        },
      });
    }

    const db = readDb();
    if (db.users.some((u) => u.email === normalizedEmail)) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const newUser = {
      _id: genId(),
      name,
      email: normalizedEmail,
      password: bcrypt.hashSync(password, 10),
      phone: phone || '',
      city: city || '',
      role: 'customer',
      savedTheatres: [],
      preferences: { preferredLanguage: 'te-IN', notificationsEnabled: true },
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    writeDb(db);

    const token = generateToken(newUser);
    const { password: _pw, ...safeUser } = newUser;
    res.status(201).json({ token, user: safeUser });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const normalizedEmail = String(email).toLowerCase().trim();

    if (getDbStatus().connected) {
      const user = await User.findOne({ email: normalizedEmail }).select('+password');
      if (!user || !(await user.matchPassword(password))) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }
      const token = generateToken(user);
      return res.json({
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          city: user.city,
          role: user.role,
          savedTheatres: user.savedTheatres,
        },
      });
    }

    const db = readDb();
    const user = db.users.find((u) => u.email === normalizedEmail);
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const token = generateToken(user);
    const { password: _pw, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (error) {
    next(error);
  }
}

async function getProfile(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const user = await User.findById(req.user._id).populate('savedTheatres');
      return res.json({ user });
    }
    const db = readDb();
    const user = db.users.find((u) => u._id === req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    const { password: _pw, ...safeUser } = user;
    safeUser.savedTheatres = (user.savedTheatres || [])
      .map((tid) => db.theatres.find((t) => t._id === tid))
      .filter(Boolean);
    res.json({ user: safeUser });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, city, preferences } = req.body;
    if (getDbStatus().connected) {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found.' });
      if (name !== undefined) user.name = name;
      if (phone !== undefined) user.phone = phone;
      if (city !== undefined) user.city = city;
      if (preferences !== undefined) {
        user.preferences = { ...user.preferences.toObject(), ...preferences };
      }
      await user.save();
      const updated = await User.findById(user._id).populate('savedTheatres');
      return res.json({ user: updated });
    }

    const db = readDb();
    const user = db.users.find((u) => u._id === req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (city !== undefined) user.city = city;
    if (preferences !== undefined) {
      user.preferences = { ...(user.preferences || {}), ...preferences };
    }
    writeDb(db);
    const { password: _pw, ...safeUser } = user;
    res.json({ user: safeUser });
  } catch (error) {
    next(error);
  }
}

async function toggleSavedTheatre(req, res, next) {
  try {
    const { theatreId } = req.params;
    if (getDbStatus().connected) {
      const user = await User.findById(req.user._id);
      if (!user) return res.status(404).json({ message: 'User not found.' });
      const exists = user.savedTheatres.some((id) => String(id) === String(theatreId));
      user.savedTheatres = exists
        ? user.savedTheatres.filter((id) => String(id) !== String(theatreId))
        : [...user.savedTheatres, theatreId];
      await user.save();
      const updated = await User.findById(user._id).populate('savedTheatres');
      return res.json({ savedTheatres: updated.savedTheatres });
    }

    const db = readDb();
    const user = db.users.find((u) => u._id === req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });
    const list = user.savedTheatres || [];
    user.savedTheatres = list.includes(theatreId)
      ? list.filter((id) => id !== theatreId)
      : [...list, theatreId];
    writeDb(db);
    res.json({
      savedTheatres: user.savedTheatres
        .map((tid) => db.theatres.find((t) => t._id === tid))
        .filter(Boolean),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getProfile,
  updateProfile,
  toggleSavedTheatre,
};
