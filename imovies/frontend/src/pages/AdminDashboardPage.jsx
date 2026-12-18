import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Film,
  Building2,
  CalendarClock,
  Users,
  Ticket,
  Upload,
  Trash2,
  Plus,
  Pencil,
  QrCode,
  CheckCircle2,
  XCircle,
  Star,
} from 'lucide-react';
import api from '../services/api';

const ADMIN_TABS = [
  { key: 'overview', label: 'Analytics', icon: BarChart3 },
  { key: 'movies', label: 'Movies & Posters', icon: Film },
  { key: 'theatres', label: 'Theatres & Screens', icon: Building2 },
  { key: 'shows', label: 'Showtimes', icon: CalendarClock },
  { key: 'bookings', label: 'Bookings & Users', icon: Users },
  { key: 'verify', label: 'Verify Ticket (QR)', icon: QrCode },
];

const EMPTY_MOVIE_FORM = {
  title: '',
  language: 'Telugu',
  status: 'now_showing',
  certificate: 'UA',
  durationMinutes: 150,
  releaseDate: new Date().toISOString().slice(0, 10),
  rating: 8.5,
  genres: 'Action, Drama',
  cast: '',
  director: '',
  posterUrl: '',
  screenPosterUrl: '',
  heroDisplayMode: 'poster',
  featuredVideoUrl: '',
  description: '',
  isFeaturedHomepage: false,
};

export default function AdminDashboardPage() {
  const [searchParams] = useSearchParams();
  const editParam = searchParams.get('editMovie');
  const tabParam = searchParams.get('tab');

  const [tab, setTab] = useState(editParam ? 'movies' : tabParam || 'overview');
  const [editingMovieId, setEditingMovieId] = useState(editParam || null);
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE_FORM);

  const [stats, setStats] = useState(null);
  const [movies, setMovies] = useState([]);
  const [theatres, setTheatres] = useState([]);
  const [shows, setShows] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [screensByTheatre, setScreensByTheatre] = useState({});
  const [dbHealth, setDbHealth] = useState(null);
  const [feedback, setFeedback] = useState('');

  const [verifyInput, setVerifyInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);

  const [theatreForm, setTheatreForm] = useState({
    name: '',
    address: '',
    city: 'Hyderabad',
    state: 'Telangana',
    lat: '17.385',
    lng: '78.4867',
  });

  const [screenForm, setScreenForm] = useState({
    theatreId: '',
    name: 'Screen 1 • Balcony & 3D',
    screenType: 'Dolby Atmos',
    standardPrice: 180,
    premiumPrice: 350,
    vipPrice: 500,
  });

  const [showForm, setShowForm] = useState({
    movie: '',
    theatre: '',
    screen: '',
    showDate: new Date().toISOString().slice(0, 10),
    showTime: '06:30 PM',
    standard: 180,
    premium: 350,
    vip: 500,
  });

  function populateMovieForm(m) {
    setEditingMovieId(m._id);
    setMovieForm({
      title: m.title || '',
      language: m.language || 'Telugu',
      status: m.status || 'now_showing',
      certificate: m.certificate || 'UA',
      durationMinutes: m.durationMinutes || 150,
      releaseDate: m.releaseDate ? String(m.releaseDate).slice(0, 10) : new Date().toISOString().slice(0, 10),
      rating: m.rating ?? 8.5,
      genres: (m.genres || ['Action', 'Drama']).join(', '),
      cast: (m.cast || []).map((c) => c.name).join(', '),
      director: m.crew?.find((c) => c.job === 'Director')?.name || '',
      posterUrl: m.posterUrl || '',
      screenPosterUrl: m.screenPosterUrl || m.posterUrl || '',
      heroDisplayMode: m.heroDisplayMode || 'poster',
      featuredVideoUrl: m.featuredVideoUrl || m.trailerUrl || '',
      description: m.description || '',
      isFeaturedHomepage: Boolean(m.isFeaturedHomepage),
    });
  }

  async function loadAll() {
    try {
      const [hRes, sRes, mRes, tRes, shRes, uRes, bRes] = await Promise.all([
        api.get('/health'),
        api.get('/admin/stats'),
        api.get('/movies'),
        api.get('/theatres'),
        api.get('/shows'),
        api.get('/admin/users'),
        api.get('/admin/bookings'),
      ]);
      setDbHealth(hRes.data?.database || null);
      setStats(sRes.data);
      const movieList = mRes.data.movies || [];
      setMovies(movieList);
      if (editParam) {
        const target = movieList.find((m) => m._id === editParam);
        if (target) populateMovieForm(target);
      }
      const theatreList = tRes.data.theatres || [];
      setTheatres(theatreList);
      setShows(shRes.data.shows || []);
      setUsers(uRes.data.users || []);
      setBookings(bRes.data.bookings || []);

      if (theatreList.length > 0) {
        const entries = await Promise.all(
          theatreList.map(async (t) => {
            const r = await api.get(`/theatres/${t._id}/screens`);
            return [t._id, r.data.screens || []];
          })
        );
        setScreensByTheatre(Object.fromEntries(entries));
      }
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Error loading admin data.');
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleFileUpload(file, fieldName) {
    if (!file) return;
    const fd = new FormData();
    fd.append('media', file);
    setFeedback(`Uploading ${file.name}...`);
    const { data } = await api.post('/movies/upload', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setMovieForm((prev) => ({ ...prev, [fieldName]: data.url }));
    setFeedback(`Uploaded ${file.name} -> ${data.url}`);
  }

  async function handleSaveMovie(e) {
    e.preventDefault();
    const langCodeMap = {
      Telugu: 'te-IN',
      Hindi: 'hi-IN',
      Tamil: 'ta-IN',
      Malayalam: 'ml-IN',
      English: 'en-US',
    };
    const cast = movieForm.cast
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, character: 'Cast' }));

    const payload = {
      title: movieForm.title.trim(),
      language: movieForm.language,
      languageCode: langCodeMap[movieForm.language] || 'te-IN',
      status: movieForm.status,
      certificate: movieForm.certificate,
      durationMinutes: Number(movieForm.durationMinutes) || 150,
      releaseDate: movieForm.releaseDate,
      rating: Number(movieForm.rating) || 8.0,
      genres: movieForm.genres.split(',').map((g) => g.trim()).filter(Boolean),
      cast,
      crew: movieForm.director.trim() ? [{ name: movieForm.director.trim(), job: 'Director' }] : [],
      posterUrl: movieForm.posterUrl.trim(),
      screenPosterUrl: (movieForm.screenPosterUrl || movieForm.posterUrl).trim(),
      heroDisplayMode: movieForm.heroDisplayMode,
      featuredVideoUrl: movieForm.featuredVideoUrl.trim(),
      trailerUrl: movieForm.featuredVideoUrl.trim(),
      description: movieForm.description.trim(),
      isFeaturedHomepage: movieForm.isFeaturedHomepage,
    };

    if (editingMovieId) {
      await api.put(`/movies/${editingMovieId}`, payload);
      setFeedback(`Updated "${payload.title}" (3D Screen & Home Poster synced).`);
      setEditingMovieId(null);
    } else {
      await api.post('/movies', payload);
      setFeedback(`Added "${payload.title}" to IMOVIES catalog.`);
    }
    setMovieForm(EMPTY_MOVIE_FORM);
    loadAll();
  }

  async function handleDeleteMovie(id) {
    if (!window.confirm('Remove this movie and its scheduled showtimes?')) return;
    await api.delete(`/movies/${id}`);
    if (editingMovieId === id) {
      setEditingMovieId(null);
      setMovieForm(EMPTY_MOVIE_FORM);
    }
    setFeedback('Movie and scheduled shows removed.');
    loadAll();
  }

  async function handleSetHomePoster(movieId) {
    await api.put(`/movies/${movieId}`, { isFeaturedHomepage: true, heroDisplayMode: 'poster' });
    setFeedback('Updated Home Page Hero Poster!');
    loadAll();
  }

  async function handleVerifyTicket(e) {
    e.preventDefault();
    setVerifyResult(null);
    try {
      const { data } = await api.post('/admin/verify-ticket', { codeOrPayload: verifyInput });
      setVerifyResult(data);
    } catch (err) {
      setVerifyResult({
        valid: false,
        message: err.response?.data?.message || 'Verification failed.',
      });
    }
  }

  const statCards = [
    { label: 'Total Users', value: stats?.stats?.totalUsers ?? 0 },
    { label: 'Total Movies', value: stats?.stats?.totalMovies ?? 0 },
    { label: 'Total Theatres', value: stats?.stats?.totalTheatres ?? 0 },
    { label: 'Total Bookings', value: stats?.stats?.totalBookings ?? 0 },
    { label: 'Total Revenue (INR)', value: `₹${stats?.stats?.totalRevenue ?? 0}` },
  ];

  return (
    <div>
      <div className="section-header">
        <div>
          <h1 className="section-title">IMOVIES Admin Dashboard</h1>
          <p className="section-subtitle">
            Manage movies, 3D screen &amp; home posters, Balcony theatres, showtimes, revenue &amp; ticket verification
          </p>
        </div>
        {dbHealth && (
          <span className={`badge ${dbHealth.connected ? 'badge-green' : 'badge-gold'}`}>
            {dbHealth.connected
              ? `MongoDB Connected (${dbHealth.dbName || 'imovies'})`
              : 'Local JSON Store (Set MONGO_URI in backend/.env to save to MongoDB)'}
          </span>
        )}
      </div>

      {feedback && <div className="badge badge-green" style={{ marginBottom: 16, padding: '8px 14px' }}>{feedback}</div>}

      <div className="chip-row" style={{ marginBottom: 24 }}>
        {ADMIN_TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} type="button" className={`chip ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            <Icon size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
            {statCards.map((c) => (
              <div key={c.label} className="card-surface" style={{ padding: 20 }}>
                <div style={{ color: '#A6B0C3', fontSize: '0.86rem' }}>{c.label}</div>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: 6, color: '#318BFF' }}>{c.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            <div className="card-surface" style={{ padding: 20 }}>
              <h3 style={{ marginTop: 0 }}>Popular Movies (MongoDB Aggregation)</h3>
              {(stats?.popularMovies || []).length === 0 ? (
                <p style={{ color: '#A6B0C3' }}>No confirmed ticket analytics yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {stats.popularMovies.map((item) => (
                    <div key={item._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
                      <span>{item.movie?.title || 'Movie'}</span>
                      <strong style={{ color: '#318BFF' }}>{item.ticketsSold} tickets (₹{item.revenue} INR)</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card-surface" style={{ padding: 20 }}>
              <h3 style={{ marginTop: 0 }}>Theatre Occupancy</h3>
              {(stats?.theatreOccupancy || []).length === 0 ? (
                <p style={{ color: '#A6B0C3' }}>No scheduled shows yet.</p>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {stats.theatreOccupancy.map((occ) => (
                    <div key={occ.showId}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                        <span>{occ.theatreName} ({occ.showDate} {occ.showTime})</span>
                        <span>{occ.booked}/{occ.capacity} ({occ.occupancyPct}%)</span>
                      </div>
                      <div style={{ height: 7, borderRadius: 99, background: '#05070D', marginTop: 5, overflow: 'hidden' }}>
                        <div style={{ width: `${occ.occupancyPct}%`, height: '100%', background: '#318BFF' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'movies' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <form onSubmit={handleSaveMovie} className="card-surface" style={{ padding: 22, display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h3 style={{ margin: 0 }}>
                {editingMovieId ? `Edit Movie: ${movieForm.title}` : 'Add New Movie (All Details)'}
              </h3>
              {editingMovieId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMovieId(null);
                    setMovieForm(EMPTY_MOVIE_FORM);
                  }}
                  className="btn btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.84rem' }}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div style={formGrid}>
              <input required className="input-field" placeholder="Movie Title" value={movieForm.title} onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })} />
              <select className="select-field" value={movieForm.language} onChange={(e) => setMovieForm({ ...movieForm, language: e.target.value })}>
                <option value="Telugu">Telugu (te-IN)</option>
                <option value="Hindi">Hindi (hi-IN)</option>
                <option value="Tamil">Tamil (ta-IN)</option>
                <option value="Malayalam">Malayalam (ml-IN)</option>
                <option value="English">English (en-US)</option>
              </select>
              <select className="select-field" value={movieForm.status} onChange={(e) => setMovieForm({ ...movieForm, status: e.target.value })}>
                <option value="now_showing">Now Showing</option>
                <option value="trending">Trending</option>
                <option value="upcoming">Upcoming</option>
              </select>
              <select className="select-field" value={movieForm.certificate} onChange={(e) => setMovieForm({ ...movieForm, certificate: e.target.value })}>
                <option value="UA">U/A</option>
                <option value="U">U</option>
                <option value="A">A</option>
              </select>
              <input type="number" className="input-field" placeholder="Duration (mins)" value={movieForm.durationMinutes} onChange={(e) => setMovieForm({ ...movieForm, durationMinutes: e.target.value })} />
              <input type="date" className="input-field" value={movieForm.releaseDate} onChange={(e) => setMovieForm({ ...movieForm, releaseDate: e.target.value })} />
              <input type="number" step="0.1" min="0" max="10" className="input-field" placeholder="Rating (0-10)" value={movieForm.rating} onChange={(e) => setMovieForm({ ...movieForm, rating: e.target.value })} />
              <input className="input-field" placeholder="Genres (comma separated)" value={movieForm.genres} onChange={(e) => setMovieForm({ ...movieForm, genres: e.target.value })} />
              <input className="input-field" placeholder="Cast (comma separated)" value={movieForm.cast} onChange={(e) => setMovieForm({ ...movieForm, cast: e.target.value })} />
              <input className="input-field" placeholder="Director" value={movieForm.director} onChange={(e) => setMovieForm({ ...movieForm, director: e.target.value })} />
              <input className="input-field" placeholder="Card Poster URL" value={movieForm.posterUrl} onChange={(e) => setMovieForm({ ...movieForm, posterUrl: e.target.value })} />
              <input className="input-field" placeholder="3D Screen & Home Hero Poster URL" value={movieForm.screenPosterUrl} onChange={(e) => setMovieForm({ ...movieForm, screenPosterUrl: e.target.value })} />
              <select className="select-field" value={movieForm.heroDisplayMode} onChange={(e) => setMovieForm({ ...movieForm, heroDisplayMode: e.target.value })}>
                <option value="poster">Home Hero: Movie Poster</option>
                <option value="video">Home Hero: Featured Video</option>
              </select>
              <input className="input-field" placeholder="Trailer / Featured Video URL" value={movieForm.featuredVideoUrl} onChange={(e) => setMovieForm({ ...movieForm, featuredVideoUrl: e.target.value })} />
            </div>

            <textarea rows={3} className="textarea-field" placeholder="Movie Description" value={movieForm.description} onChange={(e) => setMovieForm({ ...movieForm, description: e.target.value })} />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <label className="btn btn-secondary" style={{ fontSize: '0.84rem' }}>
                <Upload size={15} /> Upload Card Poster
                <input type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e.target.files?.[0], 'posterUrl')} />
              </label>

              <label className="btn btn-secondary" style={{ fontSize: '0.84rem', borderColor: '#318BFF' }}>
                <Upload size={15} /> Upload 3D Screen Poster
                <input type="file" accept="image/*" hidden onChange={(e) => handleFileUpload(e.target.files?.[0], 'screenPosterUrl')} />
              </label>

              <label className="btn btn-secondary" style={{ fontSize: '0.84rem' }}>
                <Upload size={15} /> Upload MP4 Video
                <input type="file" accept="video/mp4,video/webm" hidden onChange={(e) => handleFileUpload(e.target.files?.[0], 'featuredVideoUrl')} />
              </label>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
                <input type="checkbox" checked={movieForm.isFeaturedHomepage} onChange={(e) => setMovieForm({ ...movieForm, isFeaturedHomepage: e.target.checked })} />
                Set as Home Page Hero Poster
              </label>

              <button type="submit" className="btn btn-primary" style={{ marginLeft: 'auto' }}>
                <Plus size={16} /> {editingMovieId ? 'Update Movie' : 'Add Movie'}
              </button>
            </div>
          </form>

          <div className="card-surface" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>Edit or Remove Individual Movies ({movies.length})</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {movies.map((m) => (
                <div
                  key={m._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(5,7,13,0.55)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    {m.posterUrl && <img src={m.posterUrl} alt={m.title} style={{ width: 42, height: 60, objectFit: 'cover', borderRadius: 6 }} />}
                    <div>
                      <strong>{m.title}</strong>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        <span className="badge">{m.language}</span>
                        <span className="badge">{m.status}</span>
                        {m.isFeaturedHomepage && <span className="badge badge-green">Home Hero Active</span>}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {!m.isFeaturedHomepage && (
                      <button type="button" onClick={() => handleSetHomePoster(m._id)} className="btn btn-secondary" style={{ padding: '6px 10px', fontSize: '0.82rem' }}>
                        <Star size={14} /> Set Home Poster
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        populateMovieForm(m);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '0.82rem' }}
                    >
                      <Pencil size={14} /> Edit Details &amp; Screen Poster
                    </button>
                    <button type="button" onClick={() => handleDeleteMovie(m._id)} className="btn btn-danger" style={{ padding: '6px 10px', fontSize: '0.82rem' }}>
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'theatres' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/theatres', {
                ...theatreForm,
                lat: Number(theatreForm.lat),
                lng: Number(theatreForm.lng),
              });
              setFeedback(`Theatre "${theatreForm.name}" created.`);
              loadAll();
            }}
            className="card-surface"
            style={{ padding: 22, display: 'grid', gap: 12 }}
          >
            <h3 style={{ margin: 0 }}>Add Partner Theatre</h3>
            <div style={formGrid}>
              <input required className="input-field" placeholder="Theatre Name" value={theatreForm.name} onChange={(e) => setTheatreForm({ ...theatreForm, name: e.target.value })} />
              <input required className="input-field" placeholder="Address" value={theatreForm.address} onChange={(e) => setTheatreForm({ ...theatreForm, address: e.target.value })} />
              <input required className="input-field" placeholder="City" value={theatreForm.city} onChange={(e) => setTheatreForm({ ...theatreForm, city: e.target.value })} />
              <input className="input-field" placeholder="State" value={theatreForm.state} onChange={(e) => setTheatreForm({ ...theatreForm, state: e.target.value })} />
              <input required className="input-field" placeholder="Latitude" value={theatreForm.lat} onChange={(e) => setTheatreForm({ ...theatreForm, lat: e.target.value })} />
              <input required className="input-field" placeholder="Longitude" value={theatreForm.lng} onChange={(e) => setTheatreForm({ ...theatreForm, lng: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
              <Plus size={16} /> Add Theatre
            </button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!screenForm.theatreId) return;
              await api.post(`/theatres/${screenForm.theatreId}/screens`, {
                name: screenForm.name,
                screenType: screenForm.screenType,
                basePrices: {
                  standard: Number(screenForm.standardPrice),
                  premium: Number(screenForm.premiumPrice),
                  vip: Number(screenForm.vipPrice),
                },
              });
              setFeedback(`Screen "${screenForm.name}" & 256 3D + Balcony seats generated.`);
              loadAll();
            }}
            className="card-surface"
            style={{ padding: 22, display: 'grid', gap: 12 }}
          >
            <h3 style={{ margin: 0 }}>Add Screen with Elevated Balcony (Premium) &amp; INR Pricing</h3>
            <div style={formGrid}>
              <select required className="select-field" value={screenForm.theatreId} onChange={(e) => setScreenForm({ ...screenForm, theatreId: e.target.value })}>
                <option value="">Select Theatre</option>
                {theatres.map((t) => <option key={t._id} value={t._id}>{t.name} ({t.city})</option>)}
              </select>
              <input required className="input-field" placeholder="Screen Name" value={screenForm.name} onChange={(e) => setScreenForm({ ...screenForm, name: e.target.value })} />
              <select className="select-field" value={screenForm.screenType} onChange={(e) => setScreenForm({ ...screenForm, screenType: e.target.value })}>
                <option value="Dolby Atmos">Dolby Atmos</option>
                <option value="IMAX">IMAX</option>
                <option value="3D Laser">3D Laser</option>
                <option value="Standard">Standard</option>
              </select>
              <input type="number" className="input-field" placeholder="Standard ₹ INR" value={screenForm.standardPrice} onChange={(e) => setScreenForm({ ...screenForm, standardPrice: e.target.value })} />
              <input type="number" className="input-field" placeholder="Balcony Premium ₹ INR" value={screenForm.premiumPrice} onChange={(e) => setScreenForm({ ...screenForm, premiumPrice: e.target.value })} />
              <input type="number" className="input-field" placeholder="VIP ₹ INR" value={screenForm.vipPrice} onChange={(e) => setScreenForm({ ...screenForm, vipPrice: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
              <Plus size={16} /> Create Screen &amp; 256 3D + Balcony Seats
            </button>
          </form>
        </div>
      )}

      {tab === 'shows' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/shows', {
                ...showForm,
                pricing: {
                  standard: Number(showForm.standard),
                  premium: Number(showForm.premium),
                  vip: Number(showForm.vip),
                },
              });
              setFeedback('Showtime published.');
              loadAll();
            }}
            className="card-surface"
            style={{ padding: 22, display: 'grid', gap: 12 }}
          >
            <h3 style={{ margin: 0 }}>Schedule Showtime (INR ₹)</h3>
            <div style={formGrid}>
              <select required className="select-field" value={showForm.movie} onChange={(e) => setShowForm({ ...showForm, movie: e.target.value })}>
                <option value="">Select Movie</option>
                {movies.map((m) => <option key={m._id} value={m._id}>{m.title}</option>)}
              </select>
              <select required className="select-field" value={showForm.theatre} onChange={(e) => setShowForm({ ...showForm, theatre: e.target.value, screen: '' })}>
                <option value="">Select Theatre</option>
                {theatres.map((t) => <option key={t._id} value={t._id}>{t.name}</option>)}
              </select>
              <select required className="select-field" value={showForm.screen} onChange={(e) => setShowForm({ ...showForm, screen: e.target.value })}>
                <option value="">Select Screen</option>
                {(screensByTheatre[showForm.theatre] || []).map((sc) => <option key={sc._id} value={sc._id}>{sc.name} ({sc.totalSeats} seats)</option>)}
              </select>
              <input type="date" required className="input-field" value={showForm.showDate} onChange={(e) => setShowForm({ ...showForm, showDate: e.target.value })} />
              <input required className="input-field" placeholder="Showtime (e.g. 06:30 PM)" value={showForm.showTime} onChange={(e) => setShowForm({ ...showForm, showTime: e.target.value })} />
              <input type="number" className="input-field" placeholder="Standard ₹" value={showForm.standard} onChange={(e) => setShowForm({ ...showForm, standard: e.target.value })} />
              <input type="number" className="input-field" placeholder="Balcony Premium ₹" value={showForm.premium} onChange={(e) => setShowForm({ ...showForm, premium: e.target.value })} />
              <input type="number" className="input-field" placeholder="VIP ₹" value={showForm.vip} onChange={(e) => setShowForm({ ...showForm, vip: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
              <Ticket size={16} /> Publish Showtime
            </button>
          </form>

          <div className="card-surface" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>Scheduled Shows ({shows.length})</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {shows.map((s) => (
                <div key={s._id} style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(5,7,13,0.5)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span><strong>{s.movie?.title}</strong> • {s.theatre?.name} ({s.screen?.name})</span>
                  <span className="badge">{s.showDate} {s.showTime} • Booked: {s.bookedSeats?.length || 0}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div style={{ display: 'grid', gap: 24 }}>
          <div className="card-surface" style={{ padding: 20, overflowX: 'auto' }}>
            <h3 style={{ marginTop: 0 }}>Users ({users.length})</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ color: '#A6B0C3', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  <th style={{ padding: 8 }}>Name</th>
                  <th style={{ padding: 8 }}>Email</th>
                  <th style={{ padding: 8 }}>Role</th>
                  <th style={{ padding: 8 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: 8 }}>{u.name}</td>
                    <td style={{ padding: 8 }}>{u.email}</td>
                    <td style={{ padding: 8 }}><span className={`badge ${u.role === 'admin' ? 'badge-gold' : ''}`}>{u.role}</span></td>
                    <td style={{ padding: 8 }}>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.put(`/admin/users/${u._id}/role`, { role: u.role === 'admin' ? 'customer' : 'admin' });
                          loadAll();
                        }}
                        className="btn btn-secondary"
                        style={{ padding: '5px 10px', fontSize: '0.8rem' }}
                      >
                        Switch to {u.role === 'admin' ? 'Customer' : 'Admin'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-surface" style={{ padding: 20 }}>
            <h3 style={{ marginTop: 0 }}>Recent Bookings ({bookings.length})</h3>
            <div style={{ display: 'grid', gap: 10 }}>
              {bookings.map((b) => (
                <div key={b._id} style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(5,7,13,0.5)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span><strong>{b.bookingCode}</strong> • {b.user?.email} • {b.movie?.title}</span>
                  <span className="badge">₹{b.totalAmount} INR • {b.bookingStatus}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'verify' && (
        <div className="card-surface" style={{ padding: 24, maxWidth: 680 }}>
          <h3 style={{ marginTop: 0 }}>QR-Code &amp; Booking Ticket Verification</h3>
          <p style={{ color: '#A6B0C3', fontSize: '0.92rem' }}>
            Enter a Booking Code (e.g., <code>IMV-...</code>) or paste the scanned QR JSON payload to
            verify ticket authenticity and HMAC checksum.
          </p>

          <form onSubmit={handleVerifyTicket} style={{ display: 'grid', gap: 12, marginTop: 14 }}>
            <textarea
              rows={3}
              className="textarea-field"
              placeholder='Enter Booking Code (IMV-...) or QR JSON payload {"issuer":"IMOVIES",...}'
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" style={{ width: 'fit-content' }}>
              <QrCode size={16} /> Verify Ticket
            </button>
          </form>

          {verifyResult && (
            <div
              style={{
                marginTop: 20,
                padding: 16,
                borderRadius: 12,
                background: verifyResult.valid ? 'rgba(34, 197, 94, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                border: `1px solid ${verifyResult.valid ? 'rgba(34,197,94,0.45)' : 'rgba(239,68,68,0.45)'}`,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '1.05rem', color: verifyResult.valid ? '#86EFAC' : '#FCA5A5' }}>
                {verifyResult.valid ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                <span>{verifyResult.message}</span>
              </div>
              {verifyResult.booking && (
                <div style={{ marginTop: 12, fontSize: '0.9rem', color: '#E2E8F0', display: 'grid', gap: 4 }}>
                  <div><strong>Movie:</strong> {verifyResult.booking.movie?.title}</div>
                  <div><strong>Theatre:</strong> {verifyResult.booking.theatre?.name} ({verifyResult.booking.screen?.name})</div>
                  <div><strong>Show:</strong> {verifyResult.booking.show?.showDate} at {verifyResult.booking.show?.showTime}</div>
                  <div><strong>Seats:</strong> {(verifyResult.booking.seats || []).map((s) => s.seatCode).join(', ')}</div>
                  <div><strong>Total Paid:</strong> ₹{verifyResult.booking.totalAmount} INR</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const formGrid = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: 12,
};
