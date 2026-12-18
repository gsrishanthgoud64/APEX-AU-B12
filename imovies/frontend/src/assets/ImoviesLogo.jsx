import React from 'react';

export default function ImoviesLogo({ showTagline = false, compact = false }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: compact ? 8 : 12 }}>
      <svg
        width={compact ? 34 : 42}
        height={compact ? 34 : 42}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="imoviesBlueGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#176BFF" />
            <stop offset="100%" stopColor="#318BFF" />
          </linearGradient>
          <linearGradient id="imoviesShine" x1="12" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#A6C8FF" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="13" fill="#0B1426" stroke="url(#imoviesBlueGrad)" strokeWidth="2.5" />
        <rect x="11" y="12" width="6.5" height="24" rx="3.25" fill="url(#imoviesBlueGrad)" />
        <path
          d="M22.5 13.5C22.5 12.27 23.85 11.52 24.9 12.16L37.6 19.91C38.6 20.52 38.6 21.98 37.6 22.59L24.9 30.34C23.85 30.98 22.5 30.23 22.5 29V13.5Z"
          fill="url(#imoviesShine)"
          transform="translate(0, 2.5)"
        />
      </svg>

      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span
          style={{
            fontSize: compact ? '1.15rem' : '1.4rem',
            fontWeight: 800,
            letterSpacing: '0.1em',
            background: 'linear-gradient(90deg, #FFFFFF 20%, #318BFF 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          IMOVIES
        </span>
        {showTagline && (
          <span
            style={{
              fontSize: '0.62rem',
              letterSpacing: '0.18em',
              color: '#A6B0C3',
              marginTop: 4,
              fontWeight: 600,
            }}
          >
            YOUR CINEMA. YOUR EXPERIENCE.
          </span>
        )}
      </div>
    </div>
  );
}
