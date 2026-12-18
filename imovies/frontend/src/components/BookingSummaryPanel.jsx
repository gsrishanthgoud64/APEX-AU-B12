import React from 'react';
import { Trash2, ArrowRight, Ticket, Calendar, Clock, MapPin } from 'lucide-react';

export default function BookingSummaryPanel({
  show,
  selectedSeats = [],
  onClear,
  onContinue,
  submitting = false,
}) {
  const regularSeats = selectedSeats.filter((s) => s.category === 'standard');
  const balconySeats = selectedSeats.filter((s) => s.section === 'balcony');
  const lowerPremSeats = selectedSeats.filter(
    (s) => s.category === 'premium' && s.section !== 'balcony'
  );
  const vipSeats = selectedSeats.filter((s) => s.category === 'vip');

  const regularTotal = regularSeats.reduce((sum, s) => sum + s.price, 0);
  const balconyTotal = balconySeats.reduce((sum, s) => sum + s.price, 0);
  const lowerPremTotal = lowerPremSeats.reduce((sum, s) => sum + s.price, 0);
  const vipTotal = vipSeats.reduce((sum, s) => sum + s.price, 0);

  const ticketSubtotal = regularTotal + balconyTotal + lowerPremTotal + vipTotal;
  const convenienceFee = selectedSeats.length * 25;
  const taxes = Math.round((ticketSubtotal + convenienceFee) * 0.18);
  const totalAmount = ticketSubtotal + convenienceFee + taxes;

  return (
    <aside
      className="card-surface"
      style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, position: 'sticky', top: 90 }}
    >
      <div>
        <span className="badge" style={{ marginBottom: 8 }}>
          <Ticket size={14} /> BOOKING SUMMARY (INR ₹)
        </span>
        <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{show?.movie?.title || 'Selected Movie'}</h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.88rem', color: '#A6B0C3' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MapPin size={15} color="#318BFF" />
          <span>
            {show?.theatre?.name} • {show?.screen?.name}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={15} color="#318BFF" />
          <span>{show?.showDate}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Clock size={15} color="#318BFF" />
          <span>{show?.showTime}</span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 8,
          padding: 10,
          borderRadius: 12,
          background: 'rgba(5, 7, 13, 0.6)',
          fontSize: '0.78rem',
          color: '#A6B0C3',
        }}
      >
        <span><strong style={{ color: '#DC2626' }}>●</strong> Red: Standard (₹180)</span>
        <span><strong style={{ color: '#176BFF' }}>●</strong> Blue: Selected</span>
        <span><strong style={{ color: '#F59E0B' }}>●</strong> Gold: Balcony / VIP</span>
        <span><strong style={{ color: '#64748B' }}>●</strong> Grey: Occupied</span>
      </div>

      <div
        style={{
          padding: 12,
          borderRadius: 12,
          background: 'rgba(11, 20, 38, 0.85)',
          border: '1px solid rgba(49, 139, 255, 0.2)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.86rem' }}>
          <span style={{ color: '#A6B0C3' }}>Selected Seats ({selectedSeats.length})</span>
          {selectedSeats.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              style={{
                background: 'none',
                border: 'none',
                color: '#FCA5A5',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: '0.8rem',
              }}
            >
              <Trash2 size={13} /> Clear selection
            </button>
          )}
        </div>

        {selectedSeats.length === 0 ? (
          <div style={{ color: '#A6B0C3', fontSize: '0.86rem' }}>
            Click or tap Lower Deck or Balcony seats in the 3D hall.
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {selectedSeats.map((s) => (
              <span
                key={s.seatCode}
                className={`badge ${s.section === 'balcony' || s.category === 'vip' ? 'badge-gold' : ''}`}
              >
                {s.seatCode} (₹{s.price})
              </span>
            ))}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.9rem' }}>
        {regularSeats.length > 0 && (
          <div style={rowStyle}>
            <span>Standard ({regularSeats.length})</span>
            <span>₹{regularTotal}</span>
          </div>
        )}
        {balconySeats.length > 0 && (
          <div style={rowStyle}>
            <span>Balcony Premium ({balconySeats.length})</span>
            <span>₹{balconyTotal}</span>
          </div>
        )}
        {lowerPremSeats.length > 0 && (
          <div style={rowStyle}>
            <span>Premium ({lowerPremSeats.length})</span>
            <span>₹{lowerPremTotal}</span>
          </div>
        )}
        {vipSeats.length > 0 && (
          <div style={rowStyle}>
            <span>VIP Gold ({vipSeats.length})</span>
            <span>₹{vipTotal}</span>
          </div>
        )}
        <div style={rowStyle}>
          <span>Convenience Fee</span>
          <span>₹{convenienceFee}</span>
        </div>
        <div style={rowStyle}>
          <span>Taxes (18% GST)</span>
          <span>₹{taxes}</span>
        </div>
        <div
          style={{
            ...rowStyle,
            paddingTop: 10,
            marginTop: 4,
            borderTop: '1px solid rgba(255,255,255,0.12)',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '1.08rem',
          }}
        >
          <span>Total Payable (INR)</span>
          <span style={{ color: '#318BFF' }}>₹{totalAmount}</span>
        </div>
      </div>

      <button
        type="button"
        disabled={selectedSeats.length === 0 || submitting}
        onClick={onContinue}
        className="btn btn-primary"
        style={{ width: '100%', padding: '13px 18px' }}
      >
        {submitting ? 'Locking Seats...' : 'Proceed to Razorpay (INR)'}
        <ArrowRight size={17} />
      </button>
    </aside>
  );
}

const rowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  color: '#A6B0C3',
};
