import React, { useState } from 'react';
import { MapPin, Navigation, X, Search } from 'lucide-react';
import { PRESET_CITIES, useLocationContext } from '../context/LocationContext';

export default function LocationModal() {
  const {
    isLocationModalOpen,
    setIsLocationModalOpen,
    detectCurrentLocation,
    detecting,
    permissionError,
    selectManualCity,
    radiusKm,
    setRadiusKm,
    location,
  } = useLocationContext();
  const [query, setQuery] = useState('');

  if (!isLocationModalOpen) return null;

  const filtered = PRESET_CITIES.filter(
    (c) =>
      c.city.toLowerCase().includes(query.toLowerCase()) ||
      c.state.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(5, 7, 13, 0.8)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div className="card-surface" style={{ width: '100%', maxWidth: 520, padding: 24, position: 'relative' }}>
        <button
          type="button"
          onClick={() => setIsLocationModalOpen(false)}
          aria-label="Close location modal"
          style={{ position: 'absolute', top: 16, right: 16, background: 'transparent', border: 'none', color: '#A6B0C3', cursor: 'pointer' }}
        >
          <X size={20} />
        </button>

        <h3 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>Select Your Cinema Location</h3>
        <p style={{ margin: '0 0 18px', color: '#A6B0C3', fontSize: '0.9rem' }}>
          Detect your current GPS location or pick a city to discover nearby cinemas.
        </p>

        {permissionError && (
          <div
            style={{
              marginBottom: 14,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#FCA5A5',
              fontSize: '0.86rem',
            }}
          >
            {permissionError}
          </div>
        )}

        <button
          type="button"
          onClick={detectCurrentLocation}
          disabled={detecting}
          className="btn btn-primary"
          style={{ width: '100%', marginBottom: 18 }}
        >
          <Navigation size={16} />
          {detecting ? 'Detecting Current Location...' : 'Use Current GPS Location'}
        </button>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', fontSize: '0.82rem', color: '#A6B0C3', marginBottom: 8 }}>
            Search Radius Filter
          </label>
          <div className="chip-row">
            {[5, 10, 20, 50].map((km) => (
              <button
                key={km}
                type="button"
                className={`chip ${radiusKm === km ? 'active' : ''}`}
                onClick={() => setRadiusKm(km)}
              >
                {km} km
              </button>
            ))}
          </div>
        </div>

        <div style={{ position: 'relative', marginBottom: 14 }}>
          <Search
            size={16}
            color="#A6B0C3"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="input-field"
            placeholder="Search city (e.g., Vijayawada, Hyderabad)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 38 }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }}>
          {filtered.map((item) => {
            const isSelected = location?.city === item.city;
            return (
              <button
                key={item.city}
                type="button"
                onClick={() => selectManualCity(item)}
                className="btn btn-secondary"
                style={{
                  justifyContent: 'flex-start',
                  padding: '10px 12px',
                  borderColor: isSelected ? '#318BFF' : undefined,
                  background: isSelected ? 'rgba(23, 107, 255, 0.2)' : undefined,
                }}
              >
                <MapPin size={15} color="#318BFF" />
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{item.city}</div>
                  <div style={{ fontSize: '0.75rem', color: '#A6B0C3' }}>{item.state}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
