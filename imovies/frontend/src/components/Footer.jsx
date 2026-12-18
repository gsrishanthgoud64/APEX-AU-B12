import React from 'react';
import { Link } from 'react-router-dom';
import ImoviesLogo from '../assets/ImoviesLogo';

export default function Footer() {
  return (
    <footer
      style={{
        marginTop: 72,
        borderTop: '1px solid rgba(49, 139, 255, 0.16)',
        background: '#05070D',
        padding: '44px 0 32px',
      }}
    >
      <div
        className="container"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 28,
        }}
      >
        <div>
          <ImoviesLogo showTagline />
          <p style={{ color: '#A6B0C3', fontSize: '0.9rem', marginTop: 14, lineHeight: 1.6 }}>
            Interactive 360-degree 3D cinema hall &amp; Balcony seat booking, current Telugu &amp;
            pan-Indian movies, Razorpay checkout, and downloadable PDF QR passes.
          </p>
        </div>

        <div>
          <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem' }}>Explore</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, color: '#A6B0C3', fontSize: '0.9rem' }}>
            <Link to="/movies">Now Showing Movies</Link>
            <Link to="/theatres">Nearby Theatres</Link>
            <Link to="/cinema-3d">360° 3D Cinema &amp; Balcony</Link>
            <Link to="/offers">Exclusive Offers</Link>
            <Link to="/dashboard">My Bookings &amp; PDF Tickets</Link>
          </div>
        </div>

        <div>
          <h4 style={{ margin: '0 0 12px', fontSize: '0.95rem' }}>Seat Legend (INR ₹)</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: '#A6B0C3' }}>
            <span><span style={{ color: '#DC2626' }}>●</span> Red — Standard Seat (₹180)</span>
            <span><span style={{ color: '#F59E0B' }}>●</span> Gold — Balcony Premium / VIP (₹350–₹500)</span>
            <span><span style={{ color: '#176BFF' }}>●</span> Blue — Selected Seat</span>
            <span><span style={{ color: '#64748B' }}>●</span> Grey — Occupied / Booked</span>
          </div>
        </div>
      </div>

      <div
        className="container"
        style={{
          marginTop: 32,
          paddingTop: 20,
          borderTop: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          color: '#A6B0C3',
          fontSize: '0.84rem',
        }}
      >
        <span>© {new Date().getFullYear()} IMOVIES. YOUR CINEMA. YOUR EXPERIENCE.</span>
        <span>Built with React.js • Node.js • Express.js • MongoDB • Three.js • Razorpay</span>
      </div>
    </footer>
  );
}
