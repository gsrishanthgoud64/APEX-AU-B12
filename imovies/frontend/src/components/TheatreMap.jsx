import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';

export default function TheatreMap({ userLocation, theatres = [], selectedTheatre, onSelectTheatre }) {
  const mapRef = useRef(null);
  const [mapReady, setMapReady] = useState(false);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || !mapRef.current || !userLocation) return;

    function initMap() {
      if (!window.google?.maps || !mapRef.current) return;
      const center = { lat: userLocation.lat, lng: userLocation.lng };
      const map = new window.google.maps.Map(mapRef.current, {
        center,
        zoom: 12,
        styles: [
          { elementType: 'geometry', stylers: [{ color: '#0B1426' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#A6B0C3' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#05070D' }] },
          { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#111C32' }] },
          { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#05070D' }] },
        ],
      });

      new window.google.maps.Marker({ position: center, map, title: 'Your Location' });

      theatres.forEach((t) => {
        if (typeof t.lat !== 'number' || typeof t.lng !== 'number') return;
        const marker = new window.google.maps.Marker({
          position: { lat: t.lat, lng: t.lng },
          map,
          title: t.name,
        });
        marker.addListener('click', () => onSelectTheatre?.(t));
      });

      setMapReady(true);
    }

    if (window.google?.maps) {
      initMap();
      return;
    }

    const existingScript = document.getElementById('imovies-gmaps-sdk');
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = 'imovies-gmaps-sdk';
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
      script.async = true;
      script.onload = initMap;
      document.head.appendChild(script);
    } else {
      existingScript.addEventListener('load', initMap);
    }
  }, [apiKey, userLocation, theatres, onSelectTheatre]);

  const activePoint = selectedTheatre?.lat ? selectedTheatre : userLocation;

  return (
    <div className="card-surface" style={{ overflow: 'hidden' }}>
      <div
        style={{
          padding: '14px 18px',
          borderBottom: '1px solid rgba(49, 139, 255, 0.16)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MapPin size={18} color="#318BFF" />
          <strong>Nearby Cinema Map</strong>
        </div>
        {activePoint?.lat && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${activePoint.lat},${activePoint.lng}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
          >
            <Navigation size={14} /> Open Google Maps
          </a>
        )}
      </div>

      {apiKey ? (
        <div ref={mapRef} style={{ width: '100%', height: 320, background: '#05070D' }}>
          {!mapReady && (
            <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#A6B0C3' }}>
              Loading Google Maps...
            </div>
          )}
        </div>
      ) : (
        <div style={{ position: 'relative', height: 280, background: '#05070D' }}>
          {activePoint?.lat ? (
            <iframe
              title="Cinema Location Map"
              width="100%"
              height="100%"
              style={{ border: 0, filter: 'invert(90%) hue-rotate(190deg) contrast(0.95)' }}
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${
                activePoint.lng - 0.06
              }%2C${activePoint.lat - 0.04}%2C${activePoint.lng + 0.06}%2C${
                activePoint.lat + 0.04
              }&layer=mapnik&marker=${activePoint.lat}%2C${activePoint.lng}`}
            />
          ) : (
            <div style={{ height: '100%', display: 'grid', placeItems: 'center', color: '#A6B0C3' }}>
              Detect or choose a city to preview nearby theatres on the map.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
