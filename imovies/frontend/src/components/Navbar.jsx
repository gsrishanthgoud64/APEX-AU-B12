import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MapPin, User, LogOut, ShieldCheck, Menu, X, Ticket } from 'lucide-react';
import ImoviesLogo from '../assets/ImoviesLogo';
import { useAuth } from '../context/AuthContext';
import { useLocationContext } from '../context/LocationContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { displayLabel, detecting, setIsLocationModalOpen } = useLocationContext();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/movies', label: 'Movies' },
    { to: '/theatres', label: 'Theatres' },
    { to: '/offers', label: 'Offers' },
    { to: '/dashboard', label: 'My Bookings' },
  ];

  const linkStyle = ({ isActive }) => ({
    padding: '8px 14px',
    borderRadius: 10,
    fontSize: '0.94rem',
    fontWeight: isActive ? 700 : 500,
    color: isActive ? '#FFFFFF' : '#A6B0C3',
    background: isActive ? 'rgba(23, 107, 255, 0.18)' : 'transparent',
    border: isActive ? '1px solid rgba(49, 139, 255, 0.4)' : '1px solid transparent',
    transition: 'all 0.2s ease',
  });

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        background: 'rgba(5, 7, 13, 0.84)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderBottom: '1px solid rgba(49, 139, 255, 0.16)',
      }}
    >
      <div
        className="container"
        style={{
          height: 74,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <Link to="/" aria-label="IMOVIES Home">
          <ImoviesLogo showTagline />
        </Link>

        <nav className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} style={linkStyle} end={item.to === '/'}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(true)}
            className="btn btn-secondary"
            style={{ padding: '8px 14px', fontSize: '0.86rem' }}
            title="Change Location"
          >
            <MapPin size={16} color="#318BFF" />
            <span style={{ maxWidth: 165, overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {detecting ? 'Detecting...' : displayLabel}
            </span>
          </button>

          {isAuthenticated ? (
            <div className="desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="btn btn-secondary"
                  style={{ padding: '8px 13px', fontSize: '0.86rem', borderColor: '#F59E0B', color: '#FCD34D' }}
                >
                  <ShieldCheck size={16} color="#F59E0B" /> Admin
                </Link>
              )}
              <Link to="/dashboard" className="btn btn-primary" style={{ padding: '8px 14px', fontSize: '0.86rem' }}>
                <User size={16} />
                {user?.name?.split(' ')[0] || 'Profile'}
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="btn btn-secondary"
                style={{ padding: '8px 10px' }}
                aria-label="Logout"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary desktop-nav" style={{ padding: '9px 18px', fontSize: '0.88rem' }}>
              <User size={16} /> Login
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="btn btn-secondary mobile-menu-btn"
            style={{ padding: '8px 10px', display: 'none' }}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            padding: '14px 16px 20px',
            borderTop: '1px solid rgba(49, 139, 255, 0.18)',
            background: '#0B1426',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              style={linkStyle}
              onClick={() => setMobileOpen(false)}
              end={item.to === '/'}
            >
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <Link to="/admin" style={{ padding: '8px 14px', color: '#FCD34D' }} onClick={() => setMobileOpen(false)}>
              <ShieldCheck size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              Admin Dashboard
            </Link>
          )}
          {isAuthenticated ? (
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                logout();
                setMobileOpen(false);
                navigate('/');
              }}
            >
              <LogOut size={16} /> Logout ({user?.name})
            </button>
          ) : (
            <Link to="/login" className="btn btn-primary" onClick={() => setMobileOpen(false)}>
              <Ticket size={16} /> Login / Register
            </Link>
          )}
        </div>
      )}

      <style>{`
        @media (max-width: 960px) {
          .desktop-nav { display: none !important; }
          .mobile-menu-btn { display: inline-flex !important; }
        }
      `}</style>
    </header>
  );
}
