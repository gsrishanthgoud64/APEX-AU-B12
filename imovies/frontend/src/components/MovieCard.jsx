import React from 'react';
import { Link } from 'react-router-dom';
import { Star, Play, Ticket, Calendar, Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function MovieCard({ movie, onWatchTrailer }) {
  const { isAdmin } = useAuth();
  const movieId = movie._id || movie.id || (movie.tmdbId ? `tmdb-${movie.tmdbId}` : '');
  const genresText =
    Array.isArray(movie.genres) && movie.genres.length > 0
      ? movie.genres.slice(0, 2).join(' • ')
      : 'Cinema';

  const releaseText = movie.releaseDate ? String(movie.releaseDate).slice(0, 10) : 'Coming Soon';

  return (
    <article
      className="card-surface"
      style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}
    >
      <div style={{ position: 'relative', aspectRatio: '2 / 3', background: '#0B1426', overflow: 'hidden' }}>
        {movie.posterUrl ? (
          <img
            src={movie.posterUrl}
            alt={movie.title}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.35s ease' }}
          />
        ) : (
          <div
            style={{
              width: '100%',
              height: '100%',
              display: 'grid',
              placeItems: 'center',
              color: '#A6B0C3',
              padding: 16,
              textAlign: 'center',
              background: 'linear-gradient(145deg, #111C32, #05070D)',
            }}
          >
            {movie.title}
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: 'rgba(5, 7, 13, 0.85)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            borderRadius: 999,
            padding: '4px 10px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: '0.8rem',
            fontWeight: 700,
            color: '#FCD34D',
          }}
        >
          <Star size={13} fill="#F59E0B" color="#F59E0B" />
          {movie.rating ? movie.rating : 'NR'}
        </div>

        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            background: 'rgba(23, 107, 255, 0.88)',
            borderRadius: 999,
            padding: '4px 10px',
            fontSize: '0.74rem',
            fontWeight: 700,
          }}
        >
          {movie.language || 'Telugu'}
        </div>
      </div>

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <h3
          style={{
            margin: 0,
            fontSize: '1.03rem',
            fontWeight: 700,
            lineHeight: 1.25,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {movie.title}
        </h3>

        <div style={{ fontSize: '0.82rem', color: '#A6B0C3' }}>{genresText}</div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', color: '#A6B0C3' }}>
          <Calendar size={13} color="#318BFF" />
          <span>{releaseText}</span>
        </div>

        <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', gap: 8 }}>
          <Link to={`/movies/${movieId}`} className="btn btn-primary" style={{ flex: 1, padding: '9px 10px', fontSize: '0.82rem' }}>
            <Ticket size={15} /> Book Tickets
          </Link>
          <button
            type="button"
            onClick={() => onWatchTrailer?.(movie)}
            className="btn btn-secondary"
            style={{ padding: '9px 11px', fontSize: '0.82rem' }}
            title="Watch Trailer"
            aria-label={`Watch trailer for ${movie.title}`}
          >
            <Play size={15} />
          </button>
          {isAdmin && movie._id && (
            <Link
              to={`/admin?editMovie=${encodeURIComponent(movie._id)}`}
              className="btn btn-secondary"
              style={{ padding: '9px 10px', fontSize: '0.82rem', borderColor: '#F59E0B', color: '#FCD34D' }}
              title="Edit Movie & Screen Poster"
            >
              <Pencil size={14} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
