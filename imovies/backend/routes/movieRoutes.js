const express = require('express');
const {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
  uploadMovieMedia,
  getTmdbCatalog,
  getFeaturedHomepageConfig,
} = require('../controllers/movieController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { uploadMedia } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/tmdb', getTmdbCatalog);
router.get('/featured-config', getFeaturedHomepageConfig);
router.get('/', getMovies);
router.get('/:id', getMovieById);
router.post('/upload', protect, adminOnly, uploadMedia.single('media'), uploadMovieMedia);
router.post('/', protect, adminOnly, createMovie);
router.put('/:id', protect, adminOnly, updateMovie);
router.delete('/:id', protect, adminOnly, deleteMovie);

module.exports = router;
