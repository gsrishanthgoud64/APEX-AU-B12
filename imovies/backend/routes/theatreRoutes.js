const express = require('express');
const {
  getTheatres,
  getNearbyTheatres,
  reverseGeocode,
  createTheatre,
  updateTheatre,
  createScreen,
  getTheatreScreens,
  updateScreenLayout,
} = require('../controllers/theatreController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/nearby', getNearbyTheatres);
router.get('/reverse-geocode', reverseGeocode);
router.get('/', getTheatres);
router.post('/', protect, adminOnly, createTheatre);
router.put('/:id', protect, adminOnly, updateTheatre);
router.get('/:theatreId/screens', getTheatreScreens);
router.post('/:theatreId/screens', protect, adminOnly, createScreen);
router.put('/screens/:screenId', protect, adminOnly, updateScreenLayout);

module.exports = router;
