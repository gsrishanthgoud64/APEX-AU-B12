import React, { useEffect, useState } from 'react';
import { X, Film } from 'lucide-react';
import api from '../services/api';
import FeaturedVideoPlayer from './FeaturedVideoPlayer';

export default function TrailerModal({ movie, onClose }) {
  const [trailerUrl, setTrailerUrl] = useState(movie?.trailerUrl || movie?.featuredVideoUrl || '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!movie) return;
    const directUrl = movie.featuredVideoUrl || movie.trailerUrl;
    if (directUrl) {
      setTrailerUrl(directUrl);
      return;
    }

    if (movie.tmdbId || String(movie.id || '').startsWith('tmdb-')) {
      const idParam = movie._id || movie.id || `tmdb-${movie.tmdbId}`;
      setLoading(true);
      api
        .get(`/movies/${idParam}`)
        .then(({ data }) => {
          const m = data.movie || {};
          setTrailerUrl(m.featuredVideoUrl || m.trailerUrl || '');
        })
        .catch(() => setTrailerUrl(''))
        .finally(() => setLoading(false));
    }
  }, [movie]);

  if (!movie) return null;

  const isYouTubeEmbed = trailerUrl.includes('youtube.com/embed');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(5, 7, 13, 0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div className="card-surface" style={{ width: '100%', maxWidth: 880, padding: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Film size={20} color="#318BFF" />
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{movie.title} — Trailer</h3>
          </div>
          <button type="button" onClick={onClose} className="btn btn-secondary" style={{ padding: '6px 10px' }}>
            <X size={18} />
          </button>
        </div>

        {loading ? (
          <div style={{ aspectRatio: '16 / 9', display: 'grid', placeItems: 'center' }}>
            <div className="spinner" />
          </div>
        ) : trailerUrl ? (
          isYouTubeEmbed ? (
            <div style={{ aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden' }}>
              <iframe
                src={`${trailerUrl}?autoplay=1`}
                title={`${movie.title} Trailer`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <FeaturedVideoPlayer src={trailerUrl} title={movie.title} autoPlayMuted={false} />
          )
        ) : (
          <div
            style={{
              aspectRatio: '16 / 9',
              borderRadius: 16,
              background: '#05070D',
              display: 'grid',
              placeItems: 'center',
              color: '#A6B0C3',
              textAlign: 'center',
              padding: 24,
            }}
          >
            No trailer video is currently attached to this title.
          </div>
        )}
      </div>
    </div>
  );
}
