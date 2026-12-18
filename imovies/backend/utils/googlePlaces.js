const env = require('../config/env');

function isGoogleMapsConfigured() {
  return Boolean(env.googleMapsApiKey);
}

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

async function reverseGeocodeCoords(lat, lng) {
  // Prefer Google Geocoding API when key is configured; fallback to OpenStreetMap Nominatim
  if (isGoogleMapsConfigured()) {
    const url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    url.searchParams.set('latlng', `${lat},${lng}`);
    url.searchParams.set('key', env.googleMapsApiKey);

    const response = await fetch(url.toString());
    if (response.ok) {
      const data = await response.json();
      if (data.status === 'OK' && Array.isArray(data.results) && data.results.length > 0) {
        const components = data.results[0].address_components || [];
        const pick = (type) =>
          components.find((c) => c.types.includes(type))?.long_name || '';

        const area = pick('sublocality_level_1') || pick('sublocality') || pick('neighborhood');
        const city = pick('locality') || pick('administrative_area_level_2');
        const state = pick('administrative_area_level_1');
        const country = pick('country');
        return {
          city: city || area || 'Unknown City',
          area,
          state,
          country,
          formattedAddress: data.results[0].formatted_address,
          provider: 'google',
        };
      }
    }
  }

  // OpenStreetMap Nominatim reverse geocoding (real coordinates, no invented data)
  const nomUrl = new URL('https://nominatim.openstreetmap.org/reverse');
  nomUrl.searchParams.set('format', 'jsonv2');
  nomUrl.searchParams.set('lat', String(lat));
  nomUrl.searchParams.set('lon', String(lng));

  const nomRes = await fetch(nomUrl.toString(), {
    headers: { 'User-Agent': 'IMOVIES-CinemaBooking/1.0' },
  });
  if (!nomRes.ok) {
    const err = new Error('Unable to reverse geocode coordinates.');
    err.statusCode = 502;
    throw err;
  }

  const nomData = await nomRes.json();
  const addr = nomData.address || {};
  const city = addr.city || addr.town || addr.village || addr.state_district || '';
  const area = addr.suburb || addr.neighbourhood || addr.road || '';
  const state = addr.state || '';
  const country = addr.country || '';

  return {
    city,
    area,
    state,
    country,
    formattedAddress: nomData.display_name || `${city}${state ? `, ${state}` : ''}`,
    provider: 'nominatim',
  };
}

async function fetchNearbyPlacesCinemas({ lat, lng, radiusMeters = 10000 }) {
  if (!isGoogleMapsConfigured()) {
    const err = new Error(
      'Google Places API is not configured. Set GOOGLE_MAPS_API_KEY in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  const url = new URL('https://maps.googleapis.com/maps/api/place/nearbysearch/json');
  url.searchParams.set('location', `${lat},${lng}`);
  url.searchParams.set('radius', String(Math.min(Math.max(radiusMeters, 1000), 50000)));
  url.searchParams.set('type', 'movie_theater');
  url.searchParams.set('key', env.googleMapsApiKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    const err = new Error(`Google Places request failed with status ${response.status}`);
    err.statusCode = 502;
    throw err;
  }

  const data = await response.json();
  if (!['OK', 'ZERO_RESULTS'].includes(data.status)) {
    const err = new Error(
      `Google Places API error: ${data.status}${data.error_message ? ` - ${data.error_message}` : ''}`
    );
    err.statusCode = 502;
    throw err;
  }

  return (data.results || []).map((place) => {
    const pLat = place.geometry?.location?.lat;
    const pLng = place.geometry?.location?.lng;
    const photoRef = place.photos?.[0]?.photo_reference;
    return {
      googlePlaceId: place.place_id,
      name: place.name,
      address: place.vicinity || place.formatted_address || '',
      rating: place.rating || null,
      userRatingsTotal: place.user_ratings_total || 0,
      lat: pLat,
      lng: pLng,
      distanceKm:
        typeof pLat === 'number' && typeof pLng === 'number'
          ? haversineDistanceKm(lat, lng, pLat, pLng)
          : null,
      imageUrl: photoRef
        ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${encodeURIComponent(
            photoRef
          )}&key=${encodeURIComponent(env.googleMapsApiKey)}`
        : '',
      openNow: place.opening_hours?.open_now ?? null,
      source: 'google_places',
      isBookable: false,
    };
  });
}

module.exports = {
  isGoogleMapsConfigured,
  haversineDistanceKm,
  reverseGeocodeCoords,
  fetchNearbyPlacesCinemas,
};
