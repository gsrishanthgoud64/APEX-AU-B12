import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Star, Clock, Calendar, Play, Ticket, MapPin, Box, Pencil } from 'lucide-react';
import api from '../services/api';
import TrailerModal from '../components/TrailerModal';
import { useLocationContext } from '../context/LocationContext';
import { useAuth } from '../context/AuthContext';

export default function MovieDetailsPage() {
  const { id } = useParams();
  const { displayLabel } = useLocationContext();
  const { isAdmin } = useAuth();
  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showTrailer, setShowTrailer] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/movies/${id}`)
      .then(({ data }) => {
        setMovie(data.movie);
        const loadedShows = data.shows || [];
        setShows(loadedShows);
        if (loadedShows.length > 0) setSelectedDate(loadedShows[0].showDate);
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load movie details.'))
      .finally(() => setLoading(false));
  }, [id]);

  const availableDates = useMemo(() => Array.from(new Set(shows.map((s) => s.showDate))), [shows]);

  const theatresWithShows = useMemo(() => {
    const filtered = selectedDate ? shows.filter((s) => s.showDate === selectedDate) : shows;
    const grouped = new Map();
    filtered.forEach((s) => {
      const tId = s.theatre?._id;
      if (!tId) return;
      if (!grouped.has(tId)) grouped.set(tId, { theatre: s.theatre, shows: [] });
      grouped.get(tId).shows.push(s);
    });
    return Array.from(grouped.values());
  }, [shows, selectedDate]);

  if (loading) {
    return (
      <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="container" style={{ paddingBlock: 48 }}>
        <div className="card-surface" style={{ padding: 28, textAlign: 'center' }}>
          <h2>Movie Unavailable</h2>
          <p style={{ color: '#A6B0C3' }}>{error || 'Could not find the requested movie.'}</p>
          <Link to="/movies" className="btn btn-primary">
            Back to Movies
          </Link>
        </div>
      </div>
    );
  }

  const firstShow = shows[0];

  return (
    <div>
      <section
        style={{
          position: 'relative',
          minHeight: 440,
          backgroundImage: movie.backdropUrl
            ? `linear-gradient(90deg, #05070D 12%, rgba(5,7,13,0.78) 55%, rgba(5,7,13,0.92) 100%), url(${movie.backdropUrl})`
            : 'linear-gradient(145deg, #0B1426, #05070D)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          paddingBlock: 48,
          borderBottom: '1px solid rgba(49, 139, 255, 0.2)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(200px, 260px) 1fr',
            gap: 32,
            alignItems: 'center',
          }}
        >
          <div
            style={{
              aspectRatio: '2 / 3',
              borderRadius: 18,
              overflow: 'hidden',
              border: '1px solid rgba(49, 139, 255, 0.35)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)',
              background: '#111C32',
            }}
          >
            {movie.posterUrl && (
              <img src={movie.posterUrl} alt={movie.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="badge">{movie.language || 'Telugu'}</span>
              {(movie.genres || []).map((g) => (
                <span key={g} className="badge" style={{ background: 'rgba(17,28,50,0.9)' }}>
                  {g}
                </span>
              ))}
            </div>

            <h1 style={{ margin: 0, fontSize: 'clamp(1.8rem, 3.6vw, 2.9rem)' }}>{movie.title}</h1>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, color: '#A6B0C3', fontSize: '0.94rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#FCD34D' }}>
                <Star size={16} fill="#F59E0B" /> {movie.rating || 'NR'} / 10
              </span>
              {movie.durationMinutes && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={16} color="#318BFF" /> {movie.durationMinutes} mins
                </span>
              )}
              {movie.releaseDate && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={16} color="#318BFF" /> {String(movie.releaseDate).slice(0, 10)}
                </span>
              )}
            </div>

            <p style={{ margin: 0, color: '#D1D5DB', lineHeight: 1.65, maxWidth: 740 }}>
              {movie.description || 'No synopsis available.'}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
              {firstShow ? (
                <Link to={`/book/${firstShow._id}`} className="btn btn-primary">
                  <Ticket size={17} /> BOOK TICKETS (3D CINEMA &amp; BALCONY)
                </Link>
              ) : (
                <a href="#showtimes" className="btn btn-primary">
                  <Ticket size={17} /> View Showtimes
                </a>
              )}

              {(movie.trailerUrl || movie.featuredVideoUrl) && (
                <button type="button" onClick={() => setShowTrailer(true)} className="btn btn-secondary">
                  <Play size={16} /> Watch Trailer
                </button>
              )}

              {isAdmin && movie._id && (
                <Link
                  to={`/admin?editMovie=${encodeURIComponent(movie._id)}`}
                  className="btn btn-secondary"
                  style={{ borderColor: '#F59E0B', color: '#FCD34D' }}
                >
                  <Pencil size={15} /> Edit Movie &amp; Screen Poster
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      <section id="showtimes" className="container" style={{ marginTop: 40 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Verified Showtimes — {displayLabel}</h2>
            <p className="section-subtitle">
              Select a date and showtime to enter the 360° 3D Cinema &amp; Balcony Auditorium
            </p>
          </div>
        </div>

        {availableDates.length > 0 && (
          <div className="chip-row" style={{ marginBottom: 20 }}>
            {availableDates.map((d) => (
              <button
                key={d}
                type="button"
                className={`chip ${selectedDate === d ? 'active' : ''}`}
                onClick={() => setSelectedDate(d)}
              >
                {d}
              </button>
            ))}
          </div>
        )}

        {theatresWithShows.length === 0 ? (
          <div className="card-surface" style={{ padding: 26, color: '#A6B0C3' }}>
            No admin-scheduled showtimes exist yet for this movie. An administrator can schedule
            showtimes in the <Link to="/admin" style={{ color: '#318BFF' }}>Admin Dashboard</Link> or
            you can explore the{' '}
            <Link to="/cinema-3d" style={{ color: '#318BFF' }}>360° 3D Cinema Preview</Link>.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {theatresWithShows.map(({ theatre, shows: theatreShows }) => (
              <div key={theatre._id} className="card-surface" style={{ padding: 20 }}>
                <div style={{ marginBottom: 14 }}>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{theatre.name}</h3>
                  <div style={{ color: '#A6B0C3', fontSize: '0.86rem', marginTop: 4 }}>
                    <MapPin size={14} color="#318BFF" style={{ verticalAlign: 'middle' }} />{' '}
                    {theatre.address}, {theatre.city}
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {theatreShows.map((show) => (
                    <Link
                      key={show._id}
                      to={`/book/${show._id}`}
                      className="btn btn-secondary"
                      style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2, padding: '10px 16px' }}
                    >
                      <span style={{ fontWeight: 700, color: '#318BFF' }}>
                        <Box size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {show.showTime}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#A6B0C3' }}>
                        {show.screen?.name} • ₹{show.pricing?.standard || 180}–₹{show.pricing?.vip || 500} INR
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(movie.cast?.length > 0 || movie.crew?.length > 0) && (
        <section className="container" style={{ marginTop: 48 }}>
          <h2 className="section-title" style={{ marginBottom: 18 }}>Cast &amp; Crew</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 16 }}>
            {(movie.cast || []).map((person, idx) => (
              <div key={`${person.name}-${idx}`} className="card-surface" style={{ padding: 12, textAlign: 'center' }}>
                {person.profileUrl ? (
                  <img
                    src={person.profileUrl}
                    alt={person.name}
                    style={{ width: 76, height: 76, borderRadius: '50%', objectFit: 'cover', marginBottom: 8 }}
                  />
                ) : (
                  <div
                    style={{
                      width: 76,
                      height: 76,
                      borderRadius: '50%',
                      background: '#0B1426',
                      margin: '0 auto 8px',
                      display: 'grid',
                      placeItems: 'center',
                      color: '#318BFF',
                      fontWeight: 700,
                    }}
                  >
                    {person.name?.[0]}
                  </div>
                )}
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{person.name}</div>
                <div style={{ color: '#A6B0C3', fontSize: '0.78rem' }}>{person.character}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {showTrailer && <TrailerModal movie={movie} onClose={() => setShowTrailer(false)} />}
    </div>
  );
}
