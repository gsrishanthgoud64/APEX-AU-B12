const env = require('../config/env');

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p';

function isTmdbConfigured() {
  return Boolean(env.tmdbApiKey || env.tmdbReadAccessToken);
}

function getHeaders() {
  const headers = { Accept: 'application/json' };
  if (env.tmdbReadAccessToken) {
    headers.Authorization = `Bearer ${env.tmdbReadAccessToken}`;
  }
  return headers;
}

async function tmdbFetch(endpoint, params = {}) {
  if (!isTmdbConfigured()) {
    const err = new Error(
      'TMDB API is not configured. Set TMDB_API_KEY or TMDB_READ_ACCESS_TOKEN in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  if (!env.tmdbReadAccessToken && env.tmdbApiKey) {
    url.searchParams.set('api_key', env.tmdbApiKey);
  }

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  });

  const response = await fetch(url.toString(), { headers: getHeaders() });
  if (!response.ok) {
    const body = await response.text();
    const err = new Error(`TMDB API error (${response.status}): ${body}`);
    err.statusCode = response.status === 401 ? 502 : response.status;
    throw err;
  }
  return response.json();
}

const GENRE_MAP = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

const LANGUAGE_LABELS = {
  te: 'Telugu',
  hi: 'Hindi',
  ta: 'Tamil',
  ml: 'Malayalam',
  en: 'English',
  kn: 'Kannada',
};

function normalizeTmdbMovie(m) {
  const langCode = m.original_language || 'te';
  return {
    id: `tmdb-${m.id}`,
    tmdbId: m.id,
    title: m.title || m.original_title,
    originalTitle: m.original_title,
    description: m.overview || '',
    posterUrl: m.poster_path ? `${TMDB_IMAGE_BASE}/w500${m.poster_path}` : '',
    backdropUrl: m.backdrop_path ? `${TMDB_IMAGE_BASE}/w1280${m.backdrop_path}` : '',
    rating: typeof m.vote_average === 'number' ? Number(m.vote_average.toFixed(1)) : 0,
    voteCount: m.vote_count || 0,
    releaseDate: m.release_date || '',
    language: LANGUAGE_LABELS[langCode] || langCode.toUpperCase(),
    languageCode: langCode,
    genres: Array.isArray(m.genres)
      ? m.genres.map((g) => g.name)
      : (m.genre_ids || []).map((id) => GENRE_MAP[id]).filter(Boolean),
    durationMinutes: m.runtime || null,
    popularity: m.popularity || 0,
    source: 'tmdb',
  };
}

async function fetchMoviesByCategory({ category = 'now_showing', lang = 'te', page = 1 }) {
  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10);
  const sixMonthsAhead = new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10);

  if (category === 'trending') {
    const data = await tmdbFetch('/trending/movie/week', {
      language: lang === 'te' ? 'te-IN' : `${lang}-IN`,
      page,
    });
    const filtered = lang
      ? (data.results || []).filter((item) => item.original_language === lang)
      : data.results || [];
    const results = filtered.length > 0 ? filtered : data.results || [];
    return results.map(normalizeTmdbMovie);
  }

  if (category === 'upcoming') {
    const data = await tmdbFetch('/discover/movie', {
      with_original_language: lang || 'te',
      region: 'IN',
      'primary_release_date.gte': today,
      'primary_release_date.lte': sixMonthsAhead,
      sort_by: 'primary_release_date.asc',
      page,
    });
    return (data.results || []).map(normalizeTmdbMovie);
  }

  // Default: now_showing (strictly recent releases in India window)
  const data = await tmdbFetch('/discover/movie', {
    with_original_language: lang || 'te',
    region: 'IN',
    'primary_release_date.gte': thirtyDaysAgo,
    'primary_release_date.lte': today,
    sort_by: 'popularity.desc',
    page,
  });
  return (data.results || []).map(normalizeTmdbMovie);
}

async function fetchTmdbMovieDetails(tmdbId) {
  const data = await tmdbFetch(`/movie/${tmdbId}`, {
    append_to_response: 'credits,videos',
  });

  const normalized = normalizeTmdbMovie(data);
  const videos = (data.videos?.results || []).filter(
    (v) => v.site === 'YouTube' && ['Trailer', 'Teaser'].includes(v.type)
  );
  const primaryTrailer = videos.find((v) => v.type === 'Trailer') || videos[0] || null;

  return {
    ...normalized,
    trailerKey: primaryTrailer ? primaryTrailer.key : '',
    trailerUrl: primaryTrailer ? `https://www.youtube.com/embed/${primaryTrailer.key}` : '',
    cast: (data.credits?.cast || []).slice(0, 12).map((c) => ({
      name: c.name,
      character: c.character,
      profileUrl: c.profile_path ? `${TMDB_IMAGE_BASE}/w185${c.profile_path}` : '',
    })),
    crew: (data.credits?.crew || [])
      .filter((c) => ['Director', 'Producer', 'Writer', 'Original Music Composer'].includes(c.job))
      .slice(0, 8)
      .map((c) => ({
        name: c.name,
        job: c.job,
      })),
  };
}

async function searchTmdbMovies(query, lang = '') {
  const data = await tmdbFetch('/search/movie', {
    query,
    include_adult: false,
    region: 'IN',
  });
  let results = (data.results || []).map(normalizeTmdbMovie);
  if (lang) {
    results = results.filter((m) => m.languageCode === lang);
  }
  return results;
}

module.exports = {
  isTmdbConfigured,
  fetchMoviesByCategory,
  fetchTmdbMovieDetails,
  searchTmdbMovies,
};
