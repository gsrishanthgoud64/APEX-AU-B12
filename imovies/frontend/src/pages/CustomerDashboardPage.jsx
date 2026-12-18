import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Ticket, QrCode, CreditCard, Heart, Settings, LogOut, XCircle, Download } from 'lucide-react';
import api, { downloadTicketPdf } from '../services/api';
import { useAuth } from '../context/AuthContext';
import TicketQRCard from '../components/TicketQRCard';

const TABS = [
  { key: 'upcoming', label: 'Upcoming Bookings', icon: Ticket },
  { key: 'history', label: 'Previous & All Bookings', icon: QrCode },
  { key: 'payments', label: 'Payment History', icon: CreditCard },
  { key: 'theatres', label: 'Saved Theatres', icon: Heart },
  { key: 'settings', label: 'Profile & Settings', icon: Settings },
];

export default function CustomerDashboardPage() {
  const { user, logout, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('upcoming');
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTicket, setActiveTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    preferredLanguage: user?.preferences?.preferredLanguage || 'te-IN',
  });
  const [saveMessage, setSaveMessage] = useState('');

  async function loadData() {
    setLoading(true);
    try {
      const [bRes, pRes] = await Promise.all([api.get('/bookings/my'), api.get('/payments/my')]);
      setBookings(bRes.data.bookings || []);
      setPayments(pRes.data.payments || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const today = new Date().toISOString().slice(0, 10);
  const upcomingBookings = bookings.filter(
    (b) => b.bookingStatus === 'confirmed' && (b.show?.showDate || '') >= today
  );

  async function handleCancel(bookingId) {
    if (!window.confirm('Cancel this booking and release seats?')) return;
    await api.put(`/bookings/${bookingId}/cancel`);
    loadData();
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSaveMessage('');
    await api.put('/auth/profile', {
      name: profileForm.name,
      phone: profileForm.phone,
      city: profileForm.city,
      preferences: { preferredLanguage: profileForm.preferredLanguage },
    });
    await refreshProfile();
    setSaveMessage('Account settings updated.');
  }

  return (
    <div className="container" style={{ paddingBlock: 32 }}>
      <div
        className="card-surface"
        style={{
          padding: 22,
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #176BFF, #318BFF)',
              display: 'grid',
              placeItems: 'center',
              fontSize: '1.25rem',
              fontWeight: 700,
            }}
          >
            <User size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{user?.name}</h1>
            <div style={{ color: '#A6B0C3', fontSize: '0.88rem' }}>
              {user?.email} {user?.city ? `• ${user.city}` : ''}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
          className="btn btn-danger"
        >
          <LogOut size={16} /> Logout
        </button>
      </div>

      <div className="chip-row" style={{ marginBottom: 22 }}>
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            className={`chip ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            {label}
          </button>
        ))}
      </div>

      {activeTicket && (
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 10 }}>
            <button
              type="button"
              onClick={() => downloadTicketPdf(activeTicket._id, activeTicket.bookingCode)}
              className="btn btn-primary"
            >
              <Download size={15} /> Download PDF Ticket
            </button>
            <button type="button" onClick={() => setActiveTicket(null)} className="btn btn-secondary">
              Close QR Pass
            </button>
          </div>
          <TicketQRCard booking={activeTicket} />
        </div>
      )}

      {loading ? (
        <div style={{ minHeight: 200, display: 'grid', placeItems: 'center' }}>
          <div className="spinner" />
        </div>
      ) : (
        <>
          {tab === 'upcoming' && (
            <BookingList
              bookings={upcomingBookings}
              emptyText="No upcoming confirmed bookings yet."
              onViewTicket={setActiveTicket}
              onCancel={handleCancel}
            />
          )}

          {tab === 'history' && (
            <BookingList
              bookings={bookings}
              emptyText="No booking history found."
              onViewTicket={setActiveTicket}
              onCancel={handleCancel}
            />
          )}

          {tab === 'payments' && (
            <div className="card-surface" style={{ padding: 20, overflowX: 'auto' }}>
              {payments.length === 0 ? (
                <p style={{ color: '#A6B0C3', margin: 0 }}>No payment transactions yet.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ color: '#A6B0C3', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                      <th style={thStyle}>Order ID</th>
                      <th style={thStyle}>Movie</th>
                      <th style={thStyle}>Amount (INR)</th>
                      <th style={thStyle}>Status</th>
                      <th style={thStyle}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p._id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                        <td style={tdStyle}>{p.razorpayOrderId}</td>
                        <td style={tdStyle}>{p.booking?.movie?.title || 'Movie'}</td>
                        <td style={tdStyle}>₹{p.amount} INR</td>
                        <td style={tdStyle}>
                          <span className={`badge ${p.status === 'verified' ? 'badge-green' : ''}`}>{p.status}</span>
                        </td>
                        <td style={tdStyle}>{String(p.createdAt).slice(0, 10)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'theatres' && (
            <div className="theatres-grid">
              {(user?.savedTheatres || []).length === 0 ? (
                <div className="card-surface" style={{ padding: 24, color: '#A6B0C3' }}>
                  You haven&apos;t saved any favourite theatres yet. Browse{' '}
                  <Link to="/theatres" style={{ color: '#318BFF' }}>Nearby Theatres</Link> to save one.
                </div>
              ) : (
                user.savedTheatres.map((t) => (
                  <div key={t._id} className="card-surface" style={{ padding: 18 }}>
                    <h3 style={{ margin: '0 0 6px' }}>{t.name}</h3>
                    <p style={{ margin: 0, color: '#A6B0C3', fontSize: '0.88rem' }}>{t.address}, {t.city}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="card-surface" style={{ padding: 24, maxWidth: 520, display: 'grid', gap: 14 }}>
              <h3 style={{ margin: 0 }}>Account Settings</h3>
              {saveMessage && <span className="badge badge-green">{saveMessage}</span>}
              <div>
                <label style={labelStyle}>Full Name</label>
                <input className="input-field" value={profileForm.name} onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Phone</label>
                <input className="input-field" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>City</label>
                <input className="input-field" value={profileForm.city} onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })} />
              </div>
              <div>
                <label style={labelStyle}>Preferred Language</label>
                <select className="select-field" value={profileForm.preferredLanguage} onChange={(e) => setProfileForm({ ...profileForm, preferredLanguage: e.target.value })}>
                  <option value="te-IN">Telugu</option>
                  <option value="hi-IN">Hindi</option>
                  <option value="ta-IN">Tamil</option>
                  <option value="ml-IN">Malayalam</option>
                  <option value="en-US">English</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary">Save Changes</button>
            </form>
          )}
        </>
      )}
    </div>
  );
}

function BookingList({ bookings, emptyText, onViewTicket, onCancel }) {
  if (bookings.length === 0) {
    return <div className="card-surface" style={{ padding: 26, color: '#A6B0C3' }}>{emptyText}</div>;
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      {bookings.map((b) => (
        <div
          key={b._id}
          className="card-surface"
          style={{ padding: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <strong>{b.movie?.title}</strong>
              <span className={`badge ${b.bookingStatus === 'confirmed' ? 'badge-green' : b.bookingStatus === 'cancelled' ? 'badge-red' : ''}`}>
                {b.bookingStatus}
              </span>
            </div>
            <div style={{ color: '#A6B0C3', fontSize: '0.88rem' }}>
              {b.theatre?.name} • {b.show?.showDate} at {b.show?.showTime} • Seats:{' '}
              {(b.seats || []).map((s) => `${s.seatCode}${s.section === 'balcony' ? ' (Balcony)' : ''}`).join(', ')}
            </div>
            <div style={{ color: '#318BFF', fontSize: '0.84rem', marginTop: 4 }}>
              {b.bookingCode} • ₹{b.totalAmount} INR
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {b.bookingStatus === 'confirmed' && (
              <>
                <button type="button" onClick={() => onViewTicket(b)} className="btn btn-primary" style={{ padding: '8px 13px', fontSize: '0.84rem' }}>
                  <QrCode size={15} /> QR Ticket
                </button>
                <button type="button" onClick={() => downloadTicketPdf(b._id, b.bookingCode)} className="btn btn-secondary" style={{ padding: '8px 13px', fontSize: '0.84rem' }}>
                  <Download size={15} /> PDF
                </button>
                <button type="button" onClick={() => onCancel(b._id)} className="btn btn-danger" style={{ padding: '8px 12px', fontSize: '0.84rem' }}>
                  <XCircle size={15} /> Cancel
                </button>
              </>
            )}
            {b.bookingStatus === 'pending' && (
              <Link to={`/payment/${b._id}`} className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '0.84rem' }}>
                Complete Payment
              </Link>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

const thStyle = { padding: '10px 8px', fontSize: '0.85rem' };
const tdStyle = { padding: '12px 8px', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.84rem', color: '#A6B0C3', marginBottom: 6 };
