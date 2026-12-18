import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, MapPin, Ticket, CheckCircle2 } from 'lucide-react';
import ImoviesLogo from '../assets/ImoviesLogo';

export default function TicketQRCard({ booking }) {
  if (!booking) return null;

  const seatLabels = (booking.seats || [])
    .map((s) => `${s.seatCode}${s.section === 'balcony' ? ' (Balcony Premium)' : ''}`)
    .join(', ');

  return (
    <div
      className="card-surface"
      style={{
        overflow: 'hidden',
        maxWidth: 740,
        marginInline: 'auto',
        border: '1px solid rgba(49, 139, 255, 0.4)',
      }}
    >
      <div
        style={{
          padding: '16px 22px',
          background: 'linear-gradient(135deg, rgba(23, 107, 255, 0.25), rgba(11, 20, 38, 0.95))',
          borderBottom: '1px dashed rgba(49, 139, 255, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <ImoviesLogo compact />
        <span className="badge badge-green">
          <CheckCircle2 size={14} /> {booking.bookingStatus?.toUpperCase() || 'CONFIRMED'}
        </span>
      </div>

      <div
        style={{
          padding: 24,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 24,
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <div style={{ fontSize: '0.78rem', color: '#A6B0C3', letterSpacing: '0.08em' }}>
              DIGITAL CINEMA PASS
            </div>
            <h2 style={{ margin: '4px 0', fontSize: '1.45rem' }}>{booking.movie?.title}</h2>
            <div style={{ color: '#318BFF', fontWeight: 700, fontSize: '0.92rem' }}>
              Booking ID: {booking.bookingCode}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, color: '#A6B0C3', fontSize: '0.92rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={16} color="#318BFF" />
              <span>
                {booking.theatre?.name} ({booking.screen?.name || 'Screen 1'})
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={16} color="#318BFF" />
              <span>{booking.show?.showDate}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} color="#318BFF" />
              <span>{booking.show?.showTime}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Ticket size={16} color="#318BFF" />
              <strong style={{ color: '#FFFFFF' }}>Seats: {seatLabels}</strong>
            </div>
          </div>

          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'rgba(5, 7, 13, 0.65)',
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.95rem',
            }}
          >
            <span style={{ color: '#A6B0C3' }}>Total Paid (INR)</span>
            <strong style={{ color: '#FFFFFF' }}>₹{booking.totalAmount} INR</strong>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 18,
            borderRadius: 16,
            background: '#FFFFFF',
            color: '#05070D',
          }}
        >
          {booking.qrCodeDataUrl ? (
            <img
              src={booking.qrCodeDataUrl}
              alt={`Ticket QR ${booking.bookingCode}`}
              style={{ width: 190, height: 190 }}
            />
          ) : (
            <QRCodeSVG value={booking.qrPayload || booking.bookingCode} size={190} />
          )}
          <span style={{ marginTop: 8, fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.06em' }}>
            SCAN AT CINEMA ENTRY
          </span>
        </div>
      </div>
    </div>
  );
}
