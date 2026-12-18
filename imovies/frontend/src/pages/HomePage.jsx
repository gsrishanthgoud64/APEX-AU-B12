import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Film, MapPin, ArrowRight, Navigation, Star, AlertTriangle, Box } from 'lucide-react';
import api from '../services/api';
import HeroMediaShowcase from '../components/HeroMediaShowcase';
import MovieCard from '../components/MovieCard';
import TrailerModal from '../components/TrailerModal';
import { useLocationContext } from '../context/LocationContext';

const LANGUAGES = [
  { code: 'te', label: 'Telugu' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ta', label: 'Tamil' },
  { code: 'ml', label: 'Malayalam' },
  { code: 'en', label: 'English' },
];

export default function HomePage() {
  const { location, displayLabel, radiusKm, setIsLocationModalOpen } = useLocationContext();

  const [heroConfig, setHeroConfig] = useState({
    featuredMovie: null,
    featuredPosterUrl: '',
    featuredVideoUrl: import.meta.env.VITE_FEATURED_VIDEO_URL || '/videos/imovies-featured.mp4',
    heroDisplayMode: 'poster',
  });

  const [selectedLang, setSelectedLang] = useState('te');
  const [nowShowing, setNowShowing] = useState([]);
  const [teluguMovies, setTeluguMovies] = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [upcomingMovies, setUpcomingMovies] = useState([]);
  const [notice, setNotice] = useState('');

  const [nearbyTheatres, setNearbyTheatres] = useState([]);
  const [popularCinemas, setPopularCinemas] = useState([]);
  const [trailerMovie, setTrailerMovie] = useState(null);

  useEffect(() => {
    api
      .get('/movies/featured-config')
      .then(({ data }) => setHeroConfig((prev) => ({ ...prev, ...data })))
      .catch(() => {});

    api
      .get('/theatres')
      .then(({ data }) => setPopularCinemas((data.theatres || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSections() {
      try {
        setNotice('');
        const [allLocalRes, nowRes, teRes, trendRes, upRes] = await Promise.all([
          api.get('/movies'),
          api.get('/movies/tmdb', { params: { category: 'now_showing', lang: selectedLang } }),
          api.get('/movies/tmdb', { params: { category: 'now_showing', lang: 'te' } }),
          api.get('/movies/tmdb', { params: { category: 'trending', lang: selectedLang } }),
          api.get('/movies/tmdb', { params: { category: 'upcoming', lang: selectedLang } }),
        ]);
        if (!active) return;

        const local = allLocalRes.data.movies || [];
        const dedupe = (list) => {
          const seen = new Set();
          return list.filter((m) => {
            const key = `${m._id || m.tmdbId || m.title}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        };

        setNowShowing(
          dedupe([...local.filter((m) => m.status === 'now_showing'), ...(nowRes.data.movies || [])]).slice(0, 8)
        );
        setTeluguMovies(
          dedupe([
            ...local.filter(
              (m) => (m.languageCode || '').toLowerCase().startsWith('te') && m.status !== 'upcoming'
            ),
            ...(teRes.data.movies || []),
          ]).slice(0, 8)
        );
        setTrendingMovies(
          dedupe([
            ...local.filter((m) => m.status === 'trending' || m.status === 'now_showing'),
            ...(trendRes.data.movies || []),
          ]).slice(0, 8)
        );
        setUpcomingMovies(
          dedupe([...local.filter((m) => m.status === 'upcoming'), ...(upRes.data.movies || [])]).slice(0, 8)
        );
      } catch (err) {
        if (active) setNotice(err.response?.data?.message || 'Unable to load movie sections.');
      }
    }
    loadSections();
    return () => {
      active = false;
    };
  }, [selectedLang]);

  useEffect(() => {
    if (!location?.lat || !location?.lng) return;
    api
      .get('/theatres/nearby', { params: { lat: location.lat, lng: location.lng, radiusKm } })
      .then(({ data }) => setNearbyTheatres((data.theatres || []).slice(0, 6)))
      .catch(() => {});
  }, [location, radiusKm]);

  return (
    <div>
      <section
        style={{
          padding: '32px 0 44px',
          background:
            'radial-gradient(circle at 20% 20%, rgba(23, 107, 255, 0.2), transparent 50%), linear-gradient(180deg, #070C18 0%, #05070D 100%)',
          borderBottom: '1px solid rgba(49, 139, 255, 0.14)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 28,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <span className="badge" style={{ width: 'fit-content' }}>
              <Sparkles size={14} /> YOUR CINEMA. YOUR EXPERIENCE.
            </span>

            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(2.1rem, 4.2vw, 3.45rem)',
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: '-0.03em',
              }}
            >
              Step Inside Your Seat in <span style={{ color: '#318BFF' }}>360° 3D Cinema</span>
            </h1>

            <p style={{ margin: 0, color: '#A6B0C3', fontSize: '1.05rem', lineHeight: 1.65 }}>
              Explore full 256-seat auditorium depth &amp; elevated Balcony Premium seating, rotate
              360 degrees around every row, and book in Indian Rupees (₹ INR) with Razorpay &amp; PDF
              QR passes.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/movies" className="btn btn-primary">
                <Film size={17} /> Browse Now Showing
              </Link>
              <Link to="/cinema-3d" className="btn btn-secondary">
                <Box size={17} color="#318BFF" /> Launch 360° 3D Cinema
              </Link>
              <button type="button" onClick={() => setIsLocationModalOpen(true)} className="btn btn-secondary">
                <MapPin size={17} color="#318BFF" /> {displayLabel}
              </button>
            </div>
          </div>

          <HeroMediaShowcase
            featuredMovie={heroConfig.featuredMovie}
            featuredPosterUrl={heroConfig.featuredPosterUrl}
            featuredVideoUrl={heroConfig.featuredVideoUrl}
            heroDisplayMode={heroConfig.heroDisplayMode}
          />
        </div>
      </section>

      <section className="container" style={{ marginTop: 34 }}>
        <div
          className="glass-panel"
          style={{
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Filter Language:</span>
          <div className="chip-row">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                className={`chip ${selectedLang === l.code ? 'active' : ''}`}
                onClick={() => setSelectedLang(l.code)}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div
            style={{
              marginTop: 16,
              padding: '12px 16px',
              borderRadius: 12,
              background: 'rgba(245, 158, 11, 0.12)',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              color: '#FCD34D',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: '0.9rem',
            }}
          >
            <AlertTriangle size={18} />
            <span>{notice}</span>
          </div>
        )}
      </section>

      <MovieSection title="Now Showing" subtitle="Currently running movies and verified cinema schedules" movies={nowShowing} onWatchTrailer={setTrailerMovie} seeAllTo="/movies?category=now_showing" />
      <MovieSection title="Telugu Movies" subtitle="Current Tollywood theatrical releases (te-IN)" movies={teluguMovies} onWatchTrailer={setTrailerMovie} seeAllTo="/movies?lang=te" />
      <MovieSection title="Trending Movies" subtitle="Most popular across IMOVIES audiences" movies={trendingMovies} onWatchTrailer={setTrailerMovie} seeAllTo="/movies?category=trending" />
      <MovieSection title="Upcoming Movies" subtitle="Releasing soon in theatres near you" movies={upcomingMovies} onWatchTrailer={setTrailerMovie} seeAllTo="/movies?category=upcoming" />

      <section className="container" style={{ marginTop: 52 }}>
        <div className="section-header">
          <div>
            <h2 className="section-title">Nearby Theatres</h2>
            <p className="section-subtitle">Cinemas around {displayLabel} within {radiusKm} km</p>
          </div>
          <Link to="/theatres" className="btn btn-secondary">
            Explore All Theatres <ArrowRight size={16} />
          </Link>
        </div>

        {nearbyTheatres.length === 0 ? (
          <div className="card-surface" style={{ padding: 24, color: '#A6B0C3' }}>
            Detect or select your city in the top bar to discover nearby theatres.
          </div>
        ) : (
          <div className="theatres-grid">
            {nearbyTheatres.map((t) => (
              <TheatreCard key={t._id || t.googlePlaceId} theatre={t} />
            ))}
          </div>
        )}
      </section>

      {popularCinemas.length > 0 && (
        <section className="container" style={{ marginTop: 52 }}>
          <div className="section-header">
            <div>
              <h2 className="section-title">Popular Cinemas</h2>
              <p className="section-subtitle">Partner IMOVIES auditoriums with 3D &amp; Balcony seat booking</p>
            </div>
          </div>
          <div className="theatres-grid">
            {popularCinemas.map((t) => (
              <TheatreCard key={t._id} theatre={t} />
            ))}
          </div>
        </section>
      )}

      <TrailerModal movie={trailerMovie} onClose={() => setTrailerMovie(null)} />
    </div>
  );
}

function MovieSection({ title, subtitle, movies, onWatchTrailer, seeAllTo }) {
  return (
    <section className="container" style={{ marginTop: 48 }}>
      <div className="section-header">
        <div>
          <h2 className="section-title">{title}</h2>
          <p className="section-subtitle">{subtitle}</p>
        </div>
        {seeAllTo && (
          <Link to={seeAllTo} className="btn btn-secondary" style={{ fontSize: '0.86rem' }}>
            View All <ArrowRight size={15} />
          </Link>
        )}
      </div>

      {movies.length === 0 ? (
        <div className="card-surface" style={{ padding: 22, color: '#A6B0C3', fontSize: '0.92rem' }}>
          No movies available for this section yet.
        </div>
      ) : (
        <div className="movies-grid">
          {movies.map((m) => (
            <MovieCard key={m._id || m.id || m.tmdbId} movie={m} onWatchTrailer={onWatchTrailer} />
          ))}
        </div>
      )}
    </section>
  );
}

function TheatreCard({ theatre }) {
  const lat = theatre.lat ?? theatre.location?.coordinates?.[1];
  const lng = theatre.lng ?? theatre.location?.coordinates?.[0];

  return (
    <div className="card-surface" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.08rem' }}>{theatre.name}</h3>
          <p style={{ margin: '4px 0 0', color: '#A6B0C3', fontSize: '0.86rem' }}>{theatre.address}</p>
        </div>
        {theatre.rating && (
          <span className="badge badge-gold">
            <Star size={12} fill="#F59E0B" /> {theatre.rating}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.82rem' }}>
        {typeof theatre.distanceKm === 'number' && <span className="badge">{theatre.distanceKm} km away</span>}
        {theatre.isBookable ? (
          <span className="badge badge-green">IMOVIES Bookable • Balcony &amp; 3D</span>
        ) : (
          <span className="badge">Google Places</span>
        )}
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 8, display: 'flex', gap: 8 }}>
        {theatre.isBookable && (
          <Link to="/movies" className="btn btn-primary" style={{ flex: 1, padding: '8px 12px', fontSize: '0.84rem' }}>
            Book Tickets
          </Link>
        )}
        {lat && lng && (
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
            style={{ padding: '8px 12px', fontSize: '0.84rem' }}
          >
            <Navigation size={14} /> Navigate
          </a>
        )}
      </div>
    </div>
  );
}
