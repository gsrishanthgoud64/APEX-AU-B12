import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, ShieldCheck, Ticket } from 'lucide-react';
import ImoviesLogo from '../assets/ImoviesLogo';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function doLogin(eVal, pVal) {
    setSubmitting(true);
    setError('');
    try {
      const user = await login(eVal, pVal);
      if (user.role === 'admin' && redirectTo === '/dashboard') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    doLogin(email, password);
  }

  return (
    <div className="container" style={{ minHeight: '75vh', display: 'grid', placeItems: 'center', paddingBlock: 36 }}>
      <div className="card-surface" style={{ width: '100%', maxWidth: 460, padding: 30 }}>
        <div style={{ marginBottom: 22, textAlign: 'center' }}>
          <ImoviesLogo showTagline />
          <h1 style={{ margin: '18px 0 4px', fontSize: '1.5rem' }}>Welcome Back</h1>
          <p style={{ margin: 0, color: '#A6B0C3', fontSize: '0.9rem' }}>
            Sign in to book 3D cinema &amp; Balcony seats or manage movies
          </p>
        </div>

        {error && (
          <div
            style={{
              marginBottom: 16,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#FCA5A5',
              fontSize: '0.88rem',
              display: 'flex',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <AlertCircle size={16} /> <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div>
            <label style={labelStyle}>Email Address</label>
            <input type="email" required className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label style={labelStyle}>Password</label>
            <input type="password" required className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password" />
          </div>
          <button type="submit" disabled={submitting} className="btn btn-primary" style={{ marginTop: 6 }}>
            <LogIn size={16} /> {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ fontSize: '0.82rem', color: '#A6B0C3', marginBottom: 10, textAlign: 'center' }}>
            Quick Demo Accounts
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setEmail('admin@imovies.in');
                setPassword('Admin@12345');
                doLogin('admin@imovies.in', 'Admin@12345');
              }}
              className="btn btn-secondary"
              style={{ fontSize: '0.82rem', borderColor: '#F59E0B', color: '#FCD34D' }}
            >
              <ShieldCheck size={14} /> Admin Access
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                setEmail('customer@imovies.in');
                setPassword('Customer@12345');
                doLogin('customer@imovies.in', 'Customer@12345');
              }}
              className="btn btn-secondary"
              style={{ fontSize: '0.82rem' }}
            >
              <Ticket size={14} /> Customer Demo
            </button>
          </div>
        </div>

        <p style={{ textAlign: 'center', color: '#A6B0C3', fontSize: '0.9rem', marginTop: 18 }}>
          New to IMOVIES? <Link to="/register" style={{ color: '#318BFF', fontWeight: 600 }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}

const labelStyle = { display: 'block', fontSize: '0.84rem', color: '#A6B0C3', marginBottom: 6 };
