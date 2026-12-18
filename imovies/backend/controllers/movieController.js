const { getDbStatus } = require('../config/db');
const Movie = require('../models/Movie');
const Show = require('../models/Show');
const {
  isTmdbConfigured,
  fetchMoviesByCategory,
  fetchTmdbMovieDetails,
  searchTmdbMovies,
} = require('../utils/tmdbClient');
const { genId, readDb, writeDb } = require('../utils/localStore');
const { makePosterSvg } = require('../utils/seedData');

async function getMovies(req, res, next) {
  try {
    const { status, language, search } = req.query;

    if (getDbStatus().connected) {
      const filter = {};
      if (status) filter.status = status;
      if (language && language !== 'all') {
        filter.$or = [
          { language: new RegExp(`^${language}$`, 'i') },
          { languageCode: new RegExp(`^${language}`, 'i') },
        ];
      }
      if (search) filter.title = new RegExp(search, 'i');
      const movies = await Movie.find(filter).sort({ createdAt: -1 });
      return res.json({ movies });
    }

    const db = readDb();
    let movies = [...db.movies];
    if (status) movies = movies.filter((m) => m.status === status);
    if (language && language !== 'all') {
      const langLow = String(language).toLowerCase();
      movies = movies.filter(
        (m) =>
          (m.language || '').toLowerCase() === langLow ||
          (m.languageCode || '').toLowerCase().startsWith(langLow)
      );
    }
    if (search) {
      const q = String(search).toLowerCase();
      movies = movies.filter((m) => (m.title || '').toLowerCase().includes(q));
    }
    movies.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ movies });
  } catch (error) {
    next(error);
  }
}

async function getMovieById(req, res, next) {
  try {
    const { id } = req.params;

    if (getDbStatus().connected) {
      if (String(id).startsWith('tmdb-')) {
        const tmdbId = Number(id.replace('tmdb-', ''));
        const [tmdbDetails, localMovie] = await Promise.all([
          fetchTmdbMovieDetails(tmdbId),
          Movie.findOne({ tmdbId }),
        ]);
        const shows = localMovie
          ? await Show.find({ movie: localMovie._id, status: 'scheduled' })
              .populate('theatre')
              .populate('screen')
              .sort({ showDate: 1, showTime: 1 })
          : [];
        return res.json({
          movie: {
            ...tmdbDetails,
            _id: localMovie?._id || null,
            featuredVideoUrl: localMovie?.featuredVideoUrl || '',
          },
          shows,
        });
      }

      const movie = await Movie.findById(id);
      if (!movie) return res.status(404).json({ message: 'Movie not found.' });
      const shows = await Show.find({ movie: movie._id, status: 'scheduled' })
        .populate('theatre')
        .populate('screen')
        .sort({ showDate: 1, showTime: 1 });
      return res.json({ movie, shows });
    }

    if (String(id).startsWith('tmdb-')) {
      const tmdbId = Number(id.replace('tmdb-', ''));
      const tmdbDetails = await fetchTmdbMovieDetails(tmdbId);
      return res.json({ movie: tmdbDetails, shows: [] });
    }

    const db = readDb();
    const movie = db.movies.find((m) => m._id === id);
    if (!movie) return res.status(404).json({ message: 'Movie not found.' });

    const shows = db.shows
      .filter((s) => s.movie === movie._id && s.status === 'scheduled')
      .map((s) => ({
        ...s,
        theatre: db.theatres.find((t) => t._id === s.theatre) || null,
        screen: db.screens.find((sc) => sc._id === s.screen) || null,
      }))
      .sort((a, b) => `${a.showDate}${a.showTime}`.localeCompare(`${b.showDate}${b.showTime}`));

    res.json({ movie, shows });
  } catch (error) {
    next(error);
  }
}

async function createMovie(req, res, next) {
  try {
    const payload = { ...req.body };
    if (!payload.title) {
      return res.status(400).json({ message: 'Movie title is required.' });
    }
    if (!payload.posterUrl) {
      payload.posterUrl = makePosterSvg(
        payload.title,
        `${payload.language || 'Telugu'} • ${payload.certificate || 'UA'}`
      );
    }
    if (!payload.backdropUrl) {
      payload.backdropUrl = payload.posterUrl;
    }

    if (getDbStatus().connected) {
      if (payload.isFeaturedHomepage) {
        await Movie.updateMany({}, { $set: { isFeaturedHomepage: false } });
      }
      const movie = await Movie.create({
        ...payload,
        createdBy: req.user._id,
      });
      return res.status(201).json({ movie });
    }

    const db = readDb();
    if (payload.isFeaturedHomepage) {
      db.movies.forEach((m) => {
        m.isFeaturedHomepage = false;
      });
    }
    const movie = {
      _id: genId(),
      language: 'Telugu',
      languageCode: 'te-IN',
      genres: ['Drama'],
      durationMinutes: 150,
      rating: 8.0,
      certificate: 'UA',
      status: 'now_showing',
      cast: [],
      crew: [],
      ...payload,
      createdBy: req.user._id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.movies.unshift(movie);
    writeDb(db);
    res.status(201).json({ movie });
  } catch (error) {
    next(error);
  }
}

async function updateMovie(req, res, next) {
  try {
    if (getDbStatus().connected) {
      if (req.body.isFeaturedHomepage) {
        await Movie.updateMany(
          { _id: { $ne: req.params.id } },
          { $set: { isFeaturedHomepage: false } }
        );
      }
      const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, {
        new: true,
        runValidators: true,
      });
      if (!movie) return res.status(404).json({ message: 'Movie not found.' });
      return res.json({ movie });
    }

    const db = readDb();
    const idx = db.movies.findIndex((m) => m._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: 'Movie not found.' });
    if (req.body.isFeaturedHomepage) {
      db.movies.forEach((m) => {
        m.isFeaturedHomepage = false;
      });
    }
    db.movies[idx] = {
      ...db.movies[idx],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
    res.json({ movie: db.movies[idx] });
  } catch (error) {
    next(error);
  }
}

async function deleteMovie(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const movie = await Movie.findByIdAndDelete(req.params.id);
      if (!movie) return res.status(404).json({ message: 'Movie not found.' });
      await Show.deleteMany({ movie: req.params.id });
      return res.json({ message: 'Movie and its scheduled shows removed successfully.' });
    }

    const db = readDb();
    const exists = db.movies.some((m) => m._id === req.params.id);
    if (!exists) return res.status(404).json({ message: 'Movie not found.' });
    db.movies = db.movies.filter((m) => m._id !== req.params.id);
    db.shows = db.shows.filter((s) => s.movie !== req.params.id);
    writeDb(db);
    res.json({ message: 'Movie and its scheduled shows removed successfully.' });
  } catch (error) {
    next(error);
  }
}

async function uploadMovieMedia(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No media file uploaded.' });
    }
    const isVideo = req.file.mimetype.startsWith('video/');
    const folder = isVideo ? 'videos' : 'posters';
    const url = `/uploads/${folder}/${req.file.filename}`;

    res.status(201).json({
      url,
      mediaType: isVideo ? 'video' : 'image',
      metadata: {
        filename: req.file.originalname,
        storedFilename: req.file.filename,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
        storageProvider: 'local',
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getTmdbCatalog(req, res, next) {
  try {
    const { category = 'now_showing', lang = 'te', page = 1, search = '' } = req.query;

    if (!isTmdbConfigured()) {
      // Fall back to curated local/MongoDB running catalog cleanly with configured: false notice
      let localMovies = [];
      if (getDbStatus().connected) {
        const filter = {};
        if (category === 'upcoming') filter.status = 'upcoming';
        else if (category === 'trending') filter.status = { $in: ['trending', 'now_showing'] };
        else filter.status = 'now_showing';
        localMovies = await Movie.find(filter).sort({ createdAt: -1 });
      } else {
        const db = readDb();
        localMovies = db.movies.filter((m) => {
          if (category === 'upcoming') return m.status === 'upcoming';
          if (category === 'trending') return m.status === 'trending' || m.status === 'now_showing';
          return m.status === 'now_showing';
        });
      }

      if (lang && lang !== 'all') {
        const langLow = lang.toLowerCase();
        localMovies = localMovies.filter((m) =>
          (m.languageCode || '').toLowerCase().startsWith(langLow)
        );
      }
      if (search) {
        const q = search.toLowerCase();
        localMovies = localMovies.filter((m) => m.title.toLowerCase().includes(q));
      }

      return res.json({
        configured: false,
        source: 'local_catalog',
        movies: localMovies,
      });
    }

    const movies = search
      ? await searchTmdbMovies(search, lang === 'all' ? '' : lang)
      : await fetchMoviesByCategory({ category, lang, page: Number(page) || 1 });

    res.json({ configured: true, source: 'tmdb', movies });
  } catch (error) {
    next(error);
  }
}

async function getFeaturedHomepageConfig(req, res, next) {
  try {
    let featured = null;
    if (getDbStatus().connected) {
      featured =
        (await Movie.findOne({ isFeaturedHomepage: true }).sort({ updatedAt: -1 })) ||
        (await Movie.findOne().sort({ createdAt: -1 }));
    } else {
      const db = readDb();
      featured = db.movies.find((m) => m.isFeaturedHomepage) || db.movies[0] || null;
    }

    res.json({
      featuredPosterUrl:
        featured?.screenPosterUrl || featured?.backdropUrl || featured?.posterUrl || '',
      featuredVideoUrl: featured?.featuredVideoUrl || '/videos/imovies-featured.mp4',
      heroDisplayMode: featured?.heroDisplayMode || 'poster',
      featuredMovie: featured,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getMovies,
  getMovieById,
  createMovie,
  updateMovie,
  deleteMovie,
  uploadMovieMedia,
  getTmdbCatalog,
  getFeaturedHomepageConfig,
};
