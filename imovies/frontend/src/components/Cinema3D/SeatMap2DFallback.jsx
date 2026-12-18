import React from 'react';

export default function SeatMap2DFallback({ seats = [], selectedSeatCodes = [], onToggleSeat }) {
  const selectedSet = new Set(selectedSeatCodes);

  const lowerRows = {};
  const balconyRows = {};
  seats.forEach((seat) => {
    const isBal = seat.section === 'balcony' || String(seat.rowLabel).startsWith('BAL');
    const target = isBal ? balconyRows : lowerRows;
    if (!target[seat.rowLabel]) target[seat.rowLabel] = [];
    target[seat.rowLabel].push(seat);
  });

  const renderRows = (rowsObj) =>
    Object.entries(rowsObj).map(([rowLabel, rowSeats]) => (
      <div key={rowLabel} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 48, color: '#318BFF', fontWeight: 700, fontSize: '0.82rem' }}>{rowLabel}</span>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {rowSeats.map((seat) => {
            const isSelected = selectedSet.has(seat.seatCode);
            const isOccupied = seat.status === 'occupied';
            let bg = '#DC2626';
            if (seat.category === 'vip' || seat.category === 'premium' || seat.section === 'balcony') {
              bg = '#F59E0B';
            }
            if (isOccupied) bg = '#475569';
            if (isSelected) bg = '#176BFF';

            return (
              <button
                key={seat.seatCode}
                type="button"
                disabled={isOccupied}
                onClick={() => onToggleSeat?.(seat)}
                title={`${seat.seatCode} (${seat.section === 'balcony' ? 'Balcony Premium' : seat.category}) - ₹${seat.price} INR`}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  border: isSelected ? '2px solid #FFFFFF' : '1px solid rgba(255,255,255,0.2)',
                  background: bg,
                  color: '#FFFFFF',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: isOccupied ? 'not-allowed' : 'pointer',
                }}
              >
                {seat.seatNumber}
              </button>
            );
          })}
        </div>
      </div>
    ));

  return (
    <div
      className="card-surface"
      style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18, overflowX: 'auto' }}
    >
      <div
        style={{
          width: '80%',
          maxWidth: 540,
          height: 28,
          borderRadius: '0 0 80px 80px',
          background: 'linear-gradient(180deg, #318BFF, rgba(23, 107, 255, 0.15))',
          display: 'grid',
          placeItems: 'center',
          fontSize: '0.78rem',
          fontWeight: 700,
          letterSpacing: '0.2em',
        }}
      >
        SCREEN
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{renderRows(lowerRows)}</div>

      {Object.keys(balconyRows).length > 0 && (
        <div
          style={{
            width: '100%',
            borderTop: '2px dashed rgba(245,158,11,0.45)',
            paddingTop: 14,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span className="badge badge-gold">UPPER BALCONY • PREMIUM SEATS (₹350 INR)</span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{renderRows(balconyRows)}</div>
        </div>
      )}
    </div>
  );
}
