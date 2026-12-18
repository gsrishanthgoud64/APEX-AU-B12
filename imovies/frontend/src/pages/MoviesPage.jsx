import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, AlertTriangle, Plus } from 'lucide-react';
import api from '../services/api';
import MovieCard from '../components/MovieCard';
import TrailerModal from '../components/TrailerModal';

const CATEGORIES = [
  { key: 'now_showing', label: 'Now Showing' },
  { key: 'trending', label: 'Trending' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'bookable', label: 'All IMOVIES Bookable' },
];

const LANGUAGES = [
  { code: 'te', label: 'Telugu' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'en', label: 'English' },
  { code: 'all', label: 'All Languages' },
];

export default function MoviesPage() {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState(searchParams.get('category') || 'now_showing');
  const [lang, setLang] = useState(searchParams.get('lang') || 'te');
  const [search, setSearch] = useState('');
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [trailerMovie, setTrailerMovie] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadMovies() {
      setLoading(true);
      setNotice('');
      try {
        if (category === 'bookable') {
          const { data } = await api.get('/movies', { params: { language: lang, search } });
          if (active) setMovies(data.movies || []);
        } else {
          const [localRes, tmdbRes] = await Promise.all([
            api
              .get('/movies', { params: { status: category, language: lang, search } })
              .catch(() => ({ data: { movies: [] } })),
            api
              .get('/movies/tmdb', { params: { category, lang, search } })
              .catch(() => ({ data: { movies: [] } })),
          ]);

          if (active) {
            const seen = new Set();
            const merged = [...(localRes.data.movies || []), ...(tmdbRes.data.movies || [])].filter(
              (m) => {
                const key = `${m._id || m.tmdbId || m.title}`;
                if (seen.has(key)) return false;
                seen.add(key);
                return true;
              }
            );
            setMovies(merged);
          }
        }
      } catch (err) {
        if (active) {
          setMovies([]);
          setNotice(err.response?.data?.message || 'Unable to load movies.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    const timer = setTimeout(loadMovies, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, lang, search]);

  return (
    <div className="container" style={{ paddingBlock: 32 }}>
      <div className="section-header">
        <div>
          <h1 className="section-title">Movies Catalog</h1>
          <p className="section-subtitle">
            Explore current running Telugu, Hindi, Tamil, Malayalam &amp; English cinema
          </p>
        </div>
        <Link to="/admin?tab=movies" className="btn btn-primary">
          <Plus size={16} /> Add / Remove Movies (Admin)
        </Link>
      </div>

      <div
        className="glass-panel"
        style={{ padding: 18, marginBottom: 24, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' }}>
          <div className="chip-row">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`chip ${category === c.key ? 'active' : ''}`}
                onClick={() => setCategory(c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 260, flex: '0 1 320px' }}>
            <Search
              size={16}
              color="#A6B0C3"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="input-field"
              placeholder="Search movie title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 38 }}
            />
          </div>
        </div>

        <div className="chip-row">
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              className={`chip ${lang === l.code ? 'active' : ''}`}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div
          style={{
            marginBottom: 20,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            color: '#FCD34D',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <AlertTriangle size={18} />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div style={{ minHeight: 260, display: 'grid', placeItems: 'center' }}>
          <div className="spinner" />
        </div>
      ) : movies.length === 0 ? (
        <div className="card-surface" style={{ padding: 32, textAlign: 'center', color: '#A6B0C3' }}>
          No movies matched your selected filters.
        </div>
      ) : (
        <div className="movies-grid">
          {movies.map((m) => (
            <MovieCard key={m._id || m.id || m.tmdbId} movie={m} onWatchTrailer={setTrailerMovie} />
          ))}
        </div>
      )}

      <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
    </div>
  );
}
