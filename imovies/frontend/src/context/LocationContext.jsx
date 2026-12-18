import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const LocationContext = createContext(null);

export const PRESET_CITIES = [
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { city: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5062, lng: 80.648 },
  { city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  { city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192 },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
];

export function LocationProvider({ children }) {
  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('imovies_location');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [radiusKm, setRadiusKm] = useState(20);
  const [detecting, setDetecting] = useState(false);
  const [permissionError, setPermissionError] = useState('');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const persistLocation = useCallback((loc) => {
    setLocation(loc);
    localStorage.setItem('imovies_location', JSON.stringify(loc));
  }, []);

  const detectCurrentLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      setPermissionError('Geolocation is not supported by your browser. Please select a city manually.');
      setIsLocationModalOpen(true);
      return;
    }

    setDetecting(true);
    setPermissionError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        try {
          const { data } = await api.get('/theatres/reverse-geocode', {
            params: { lat, lng },
          });
          const geo = data.location || {};
          persistLocation({
            lat,
            lng,
            city: geo.city || 'Detected Location',
            area: geo.area || '',
            state: geo.state || '',
            mode: 'gps',
          });
        } catch {
          persistLocation({
            lat,
            lng,
            city: `${lat.toFixed(3)}, ${lng.toFixed(3)}`,
            area: '',
            state: '',
            mode: 'gps',
          });
        } finally {
          setDetecting(false);
        }
      },
      (err) => {
        setDetecting(false);
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionError('Location permission was denied. Please choose your city manually.');
        } else {
          setPermissionError('Unable to detect your location automatically. Select a city manually.');
        }
        setIsLocationModalOpen(true);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
    );
  }, [persistLocation]);

  useEffect(() => {
    if (!location) {
      detectCurrentLocation();
    }
  }, [location, detectCurrentLocation]);

  const selectManualCity = useCallback(
    (cityObj) => {
      persistLocation({
        lat: cityObj.lat,
        lng: cityObj.lng,
        city: cityObj.city,
        area: '',
        state: cityObj.state,
        mode: 'manual',
      });
      setPermissionError('');
      setIsLocationModalOpen(false);
    },
    [persistLocation]
  );

  const displayLabel = location
    ? [location.city, location.state].filter(Boolean).join(', ')
    : 'Select Location';

  return (
    <LocationContext.Provider
      value={{
        location,
        displayLabel,
        radiusKm,
        setRadiusKm,
        detecting,
        permissionError,
        isLocationModalOpen,
        setIsLocationModalOpen,
        detectCurrentLocation,
        selectManualCity,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  return useContext(LocationContext);
}
