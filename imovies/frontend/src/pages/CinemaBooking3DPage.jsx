import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Grid, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import CinemaHallCanvas from '../components/Cinema3D/CinemaHallCanvas';
import SeatMap2DFallback from '../components/Cinema3D/SeatMap2DFallback';
import WebGLErrorBoundary, { isWebGLAvailable } from '../components/Cinema3D/WebGLErrorBoundary';
import BookingSummaryPanel from '../components/BookingSummaryPanel';

function buildPreviewSeats() {
  const layout = [
    { rowLabel: 'A', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15], price: 180 },
    { rowLabel: 'B', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15], price: 180 },
    { rowLabel: 'C', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15], price: 180 },
    { rowLabel: 'D', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15], price: 180 },
    { rowLabel: 'E', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15], price: 180 },
    { rowLabel: 'F', seatCount: 20, category: 'standard', section: 'lower', aisleAfter: [5, 15], price: 180 },
    { rowLabel: 'G', seatCount: 20, category: 'premium', section: 'lower', aisleAfter: [5, 15], price: 350 },
    { rowLabel: 'H', seatCount: 20, category: 'premium', section: 'lower', aisleAfter: [5, 15], price: 350 },
    { rowLabel: 'I', seatCount: 18, category: 'vip', section: 'vip', aisleAfter: [4, 14], price: 500 },
    { rowLabel: 'J', seatCount: 18, category: 'vip', section: 'vip', aisleAfter: [4, 14], price: 500 },
    { rowLabel: 'BAL-A', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15], price: 350 },
    { rowLabel: 'BAL-B', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15], price: 350 },
    { rowLabel: 'BAL-C', seatCount: 20, category: 'premium', section: 'balcony', aisleAfter: [5, 15], price: 350 },
  ];
  const sampleOccupied = new Set(['C8', 'C9', 'D10', 'D11', 'F7', 'BAL-A-9', 'BAL-A-10', 'I8']);
  const seats = [];
  layout.forEach((row, rowIndex) => {
    const prefix = row.rowLabel.includes('-') ? `${row.rowLabel}-` : row.rowLabel;
    for (let num = 1; num <= row.seatCount; num += 1) {
      const seatCode = `${prefix}${num}`;
      seats.push({
        seatCode,
        rowLabel: row.rowLabel,
        seatNumber: num,
        category: row.category,
        section: row.section,
        price: row.price,
        position: { rowIndex, colIndex: num - 1 },
        status: sampleOccupied.has(seatCode) ? 'occupied' : 'available',
      });
    }
  });
  return { layout, seats };
}

export default function CinemaBooking3DPage() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const isPreviewMode = !showId;
  const [show, setShow] = useState(null);
  const [seats, setSeats] = useState([]);
  const [rowsLayout, setRowsLayout] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [viewMode, setViewMode] = useState(() => (isWebGLAvailable() ? '3d' : '2d'));
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isPreviewMode) {
      const preview = buildPreviewSeats();
      api
        .get('/movies/featured-config')
        .then(({ data }) => {
          setShow({
            movie: data?.featuredMovie || { title: 'IMOVIES 360° Auditorium & Balcony' },
            theatre: { name: 'IMOVIES Flagship Multiplex' },
            screen: { name: 'Screen 1 • Dolby Atmos & Balcony' },
            showDate: new Date().toISOString().slice(0, 10),
            showTime: '06:30 PM',
          });
        })
        .catch(() => {
          setShow({
            movie: { title: 'IMOVIES 360° Auditorium & Balcony' },
            theatre: { name: 'IMOVIES Flagship Multiplex' },
            screen: { name: 'Screen 1 • Dolby Atmos & Balcony' },
            showDate: new Date().toISOString().slice(0, 10),
            showTime: '06:30 PM',
          });
        })
        .finally(() => {
          setRowsLayout(preview.layout);
          setSeats(preview.seats);
          setLoading(false);
        });
      return;
    }

    setLoading(true);
    setError('');
    api
      .get(`/shows/${showId}`)
      .then(({ data }) => {
        setShow(data.show);
        setSeats(data.seats || []);
        setRowsLayout(data.show?.screen?.rowsLayout || []);
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load show seating layout.'))
      .finally(() => setLoading(false));
  }, [showId, isPreviewMode]);

  const selectedSeatCodes = useMemo(() => selectedSeats.map((s) => s.seatCode), [selectedSeats]);

  function handleToggleSeat(seat) {
    if (seat.status === 'occupied') return;
    setError('');
    setSelectedSeats((prev) => {
      const exists = prev.some((s) => s.seatCode === seat.seatCode);
      if (exists) return prev.filter((s) => s.seatCode !== seat.seatCode);
      if (prev.length >= 10) {
        setError('You can select a maximum of 10 seats per booking.');
        return prev;
      }
      return [...prev, seat];
    });
  }

  async function handleContinueToPayment() {
    if (selectedSeats.length === 0) return;

    if (isPreviewMode) {
      setError(
        'This is an interactive 3D auditorium preview. Select any current Telugu movie and showtime from Movies to complete a booking & download your PDF QR ticket.'
      );
      return;
    }

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/book/${showId}` } });
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/bookings', {
        showId,
        seatCodes: selectedSeats.map((s) => s.seatCode),
      });
      navigate(`/payment/${data.booking._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not lock selected seats. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div style={{ minHeight: '65vh', display: 'grid', placeItems: 'center' }}>
        <div className="spinner" />
      </div>
    );
  }

  const screenPosterUrl =
    show?.movie?.screenPosterUrl || show?.movie?.backdropUrl || show?.movie?.posterUrl || '';

  return (
    <div className="container" style={{ paddingBlock: 28 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div>
          <h1 className="section-title" style={{ margin: 0 }}>
            3D Cinema &amp; Balcony Seat Selection
          </h1>
          <p className="section-subtitle">
            {show?.movie?.title} • {show?.theatre?.name} ({show?.showDate} at {show?.showTime})
          </p>
        </div>

        <div className="chip-row">
          <button type="button" className={`chip ${viewMode === '3d' ? 'active' : ''}`} onClick={() => setViewMode('3d')}>
            <Box size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> 360° 3D View
          </button>
          <button type="button" className={`chip ${viewMode === '2d' ? 'active' : ''}`} onClick={() => setViewMode('2d')}>
            <Grid size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} /> 2D Seat Map
          </button>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            color: '#FCA5A5',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="booking-3d-grid">
        <div>
          {viewMode === '3d' ? (
            <WebGLErrorBoundary
              fallback={
                <SeatMap2DFallback seats={seats} selectedSeatCodes={selectedSeatCodes} onToggleSeat={handleToggleSeat} />
              }
            >
              <CinemaHallCanvas
                seats={seats}
                rowsLayout={rowsLayout}
                selectedSeatCodes={selectedSeatCodes}
                onToggleSeat={handleToggleSeat}
                movieTitle={show?.movie?.title || 'IMOVIES'}
                screenPosterUrl={screenPosterUrl}
              />
            </WebGLErrorBoundary>
          ) : (
            <SeatMap2DFallback seats={seats} selectedSeatCodes={selectedSeatCodes} onToggleSeat={handleToggleSeat} />
          )}
        </div>

        <BookingSummaryPanel
          show={show}
          selectedSeats={selectedSeats}
          onClear={() => setSelectedSeats([])}
          onContinue={handleContinueToPayment}
          submitting={submitting}
        />
      </div>

      <style>{`
        .booking-3d-grid {
          display: grid;
          grid-template-columns: 1fr 340px;
          gap: 22px;
          align-items: start;
        }
        @media (max-width: 1024px) {
          .booking-3d-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
