import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Play, Ticket } from 'lucide-react';
import FeaturedVideoPlayer from './FeaturedVideoPlayer';

export default function HeroMediaShowcase({
  featuredMovie,
  featuredPosterUrl,
  featuredVideoUrl,
  heroDisplayMode = 'poster',
}) {
  const [mode, setMode] = useState(heroDisplayMode);

  useEffect(() => {
    setMode(heroDisplayMode || 'poster');
  }, [heroDisplayMode, featuredMovie?._id]);

  const title = featuredMovie?.title || 'IMOVIES Featured Experience';
  const movieId = featuredMovie?._id || featuredMovie?.id || '';
  const genres = Array.isArray(featuredMovie?.genres)
    ? featuredMovie.genres.slice(0, 2).join(' • ')
    : 'Cinema';

  if (mode === 'poster' && featuredPosterUrl) {
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          borderRadius: 22,
          overflow: 'hidden',
          background: 'linear-gradient(145deg, #070C18, #0B1426)',
          border: '1px solid rgba(49, 139, 255, 0.34)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65), 0 0 40px rgba(23, 107, 255, 0.16)',
        }}
      >
        <img
          src={featuredPosterUrl}
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'blur(22px) brightness(0.42)',
            transform: 'scale(1.12)',
          }}
        />

        <img
          src={featuredPosterUrl}
          alt={`${title} Poster`}
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block',
            padding: '12px 12px 58px',
          }}
        />

        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 2,
            background:
              'linear-gradient(180deg, rgba(5,7,13,0.4) 0%, transparent 30%, transparent 58%, rgba(5,7,13,0.94) 100%)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 14,
            left: 16,
            right: 16,
            zIndex: 3,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span className="badge">
            <Film size={14} /> NOW SHOWING POSTER
          </span>
          <button
            type="button"
            onClick={() => setMode('video')}
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'rgba(5,7,13,0.82)' }}
          >
            <Play size={13} /> Watch Video
          </button>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 18,
            right: 18,
            bottom: 14,
            zIndex: 3,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: '0.78rem', color: '#93C5FD', fontWeight: 700, letterSpacing: '0.05em' }}>
              {featuredMovie?.language || 'Telugu'} • {genres}{' '}
              {featuredMovie?.rating ? `• ★ ${featuredMovie.rating}` : ''}
            </div>
            <h2 style={{ margin: '2px 0 0', fontSize: '1.35rem' }}>{title}</h2>
          </div>

          {movieId && (
            <Link
              to={`/movies/${movieId}`}
              className="btn btn-primary"
              style={{ padding: '9px 16px', fontSize: '0.86rem' }}
            >
              <Ticket size={15} /> Book Tickets
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <FeaturedVideoPlayer
      src={featuredVideoUrl}
      title={title}
      onShowPoster={featuredPosterUrl ? () => setMode('poster') : null}
    />
  );
}
