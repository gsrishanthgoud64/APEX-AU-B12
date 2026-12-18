import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import ImoviesLogo from '../assets/ImoviesLogo';

export default function AdminLayout() {
  return (
    <div style={{ minHeight: '100vh', background: '#05070D' }}>
      <header
        style={{
          height: 68,
          borderBottom: '1px solid rgba(49, 139, 255, 0.2)',
          background: '#0B1426',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          className="container"
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Link to="/">
              <ImoviesLogo compact />
            </Link>
            <span className="badge badge-gold">
              <ShieldCheck size={14} /> ADMIN CONTROL CENTER
            </span>
          </div>

          <Link to="/" className="btn btn-secondary" style={{ padding: '8px 14px', fontSize: '0.86rem' }}>
            <ArrowLeft size={16} /> Back to Site
          </Link>
        </div>
      </header>
      <main className="container" style={{ paddingBlock: 28 }}>
        <Outlet />
      </main>
    </div>
  );
}
