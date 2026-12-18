const { getDbStatus } = require('../config/db');
const Theatre = require('../models/Theatre');
const Screen = require('../models/Screen');
const Show = require('../models/Show');
const { generateSeatsForScreen } = require('../utils/seatGenerator');
const {
  isGoogleMapsConfigured,
  haversineDistanceKm,
  reverseGeocodeCoords,
  fetchNearbyPlacesCinemas,
} = require('../utils/googlePlaces');
const { buildSeatsList, genId, readDb, writeDb } = require('../utils/localStore');
const { getDefaultRowsLayout } = require('../utils/seedData');

async function getTheatres(req, res, next) {
  try {
    const { city, search } = req.query;
    if (getDbStatus().connected) {
      const filter = { isActive: true };
      if (city) filter.city = new RegExp(city, 'i');
      if (search) filter.name = new RegExp(search, 'i');
      const theatres = await Theatre.find(filter).sort({ name: 1 });
      return res.json({ theatres });
    }

    const db = readDb();
    let theatres = db.theatres.filter((t) => t.isActive !== false);
    if (city) {
      const cLow = String(city).toLowerCase();
      theatres = theatres.filter((t) => (t.city || '').toLowerCase().includes(cLow));
    }
    if (search) {
      const q = String(search).toLowerCase();
      theatres = theatres.filter((t) => (t.name || '').toLowerCase().includes(q));
    }
    res.json({ theatres });
  } catch (error) {
    next(error);
  }
}

async function getNearbyTheatres(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Math.min(Math.max(Number(req.query.radiusKm) || 20, 1), 50);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'Valid lat and lng query parameters are required.' });
    }

    let bookableResults = [];

    if (getDbStatus().connected) {
      const dbTheatres = await Theatre.find({
        isActive: true,
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [lng, lat] },
            $maxDistance: radiusKm * 1000,
          },
        },
      });
      const showCounts = await Show.aggregate([
        { $match: { theatre: { $in: dbTheatres.map((t) => t._id) }, status: 'scheduled' } },
        { $group: { _id: '$theatre', count: { $sum: 1 } } },
      ]);
      const showCountMap = new Map(showCounts.map((s) => [String(s._id), s.count]));
      bookableResults = dbTheatres.map((t) => {
        const [tLng, tLat] = t.location.coordinates;
        return {
          _id: t._id,
          name: t.name,
          address: t.address,
          city: t.city,
          state: t.state,
          imageUrl: t.imageUrl,
          rating: t.rating,
          amenities: t.amenities,
          googlePlaceId: t.googlePlaceId || null,
          lat: tLat,
          lng: tLng,
          distanceKm: haversineDistanceKm(lat, lng, tLat, tLng),
          isBookable: true,
          activeShowCount: showCountMap.get(String(t._id)) || 0,
          source: 'imovies_partner',
        };
      });
    } else {
      const db = readDb();
      bookableResults = db.theatres
        .map((t) => {
          const [tLng, tLat] = t.location.coordinates;
          const distanceKm = haversineDistanceKm(lat, lng, tLat, tLng);
          return {
            ...t,
            lat: tLat,
            lng: tLng,
            distanceKm,
            isBookable: true,
            activeShowCount: db.shows.filter((s) => s.theatre === t._id && s.status === 'scheduled')
              .length,
            source: 'imovies_partner',
          };
        })
        .filter((t) => t.distanceKm <= radiusKm);
    }

    let googlePlacesResults = [];
    let googlePlacesError = null;
    if (isGoogleMapsConfigured()) {
      try {
        const places = await fetchNearbyPlacesCinemas({
          lat,
          lng,
          radiusMeters: radiusKm * 1000,
        });
        const existingPlaceIds = new Set(bookableResults.map((b) => b.googlePlaceId).filter(Boolean));
        googlePlacesResults = places.filter((p) => !existingPlaceIds.has(p.googlePlaceId));
      } catch (err) {
        googlePlacesError = err.message;
      }
    }

    res.json({
      googlePlacesConfigured: isGoogleMapsConfigured(),
      googlePlacesError,
      radiusKm,
      bookableTheatres: bookableResults,
      discoveredTheatres: googlePlacesResults,
      theatres: [...bookableResults, ...googlePlacesResults].sort(
        (a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999)
      ),
    });
  } catch (error) {
    next(error);
  }
}

async function reverseGeocode(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ message: 'Valid lat and lng are required.' });
    }
    const location = await reverseGeocodeCoords(lat, lng);
    res.json({ location });
  } catch (error) {
    next(error);
  }
}

async function createTheatre(req, res, next) {
  try {
    const { name, address, city, state, lat, lng, imageUrl, rating, amenities, googlePlaceId } =
      req.body;
    if (!name || !address || !city || lat === undefined || lng === undefined) {
      return res.status(400).json({ message: 'name, address, city, lat, and lng are required.' });
    }

    if (getDbStatus().connected) {
      const theatre = await Theatre.create({
        name,
        address,
        city,
        state: state || '',
        location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        imageUrl: imageUrl || '',
        rating: rating ?? 4.5,
        amenities: Array.isArray(amenities) ? amenities : ['Balcony Premium', 'Dolby Atmos'],
        googlePlaceId: googlePlaceId || undefined,
        isBookable: true,
      });
      return res.status(201).json({ theatre });
    }

    const db = readDb();
    const theatre = {
      _id: genId(),
      name,
      address,
      city,
      state: state || '',
      location: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
      imageUrl: imageUrl || '',
      rating: rating ?? 4.5,
      amenities: Array.isArray(amenities) ? amenities : ['Balcony Premium', 'Dolby Atmos'],
      isBookable: true,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.theatres.push(theatre);
    writeDb(db);
    res.status(201).json({ theatre });
  } catch (error) {
    next(error);
  }
}

async function updateTheatre(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const update = { ...req.body };
      if (req.body.lat !== undefined && req.body.lng !== undefined) {
        update.location = {
          type: 'Point',
          coordinates: [Number(req.body.lng), Number(req.body.lat)],
        };
      }
      const theatre = await Theatre.findByIdAndUpdate(req.params.id, update, {
        new: true,
        runValidators: true,
      });
      if (!theatre) return res.status(404).json({ message: 'Theatre not found.' });
      return res.json({ theatre });
    }

    const db = readDb();
    const idx = db.theatres.findIndex((t) => t._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: 'Theatre not found.' });
    db.theatres[idx] = { ...db.theatres[idx], ...req.body };
    writeDb(db);
    res.json({ theatre: db.theatres[idx] });
  } catch (error) {
    next(error);
  }
}

async function createScreen(req, res, next) {
  try {
    const { theatreId } = req.params;
    const rowsLayout = req.body.rowsLayout || getDefaultRowsLayout();
    const basePrices = req.body.basePrices || { standard: 180, premium: 350, vip: 500 };

    if (getDbStatus().connected) {
      const theatre = await Theatre.findById(theatreId);
      if (!theatre) return res.status(404).json({ message: 'Theatre not found.' });
      const screen = await Screen.create({
        theatre: theatreId,
        name: req.body.name || 'Screen 1',
        screenType: req.body.screenType || 'Dolby Atmos',
        rowsLayout,
        basePrices,
      });
      const seats = await generateSeatsForScreen(screen);
      return res.status(201).json({ screen, seatsCount: seats.length });
    }

    const db = readDb();
    const theatre = db.theatres.find((t) => t._id === theatreId);
    if (!theatre) return res.status(404).json({ message: 'Theatre not found.' });
    const screenId = genId();
    const newSeats = buildSeatsList(screenId, rowsLayout, basePrices);
    const screen = {
      _id: screenId,
      theatre: theatreId,
      name: req.body.name || 'Screen 1',
      screenType: req.body.screenType || 'Dolby Atmos',
      rowsLayout,
      basePrices,
      totalSeats: newSeats.length,
      createdAt: new Date().toISOString(),
    };
    db.screens.push(screen);
    db.seats.push(...newSeats);
    writeDb(db);
    res.status(201).json({ screen, seatsCount: newSeats.length });
  } catch (error) {
    next(error);
  }
}

async function getTheatreScreens(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const screens = await Screen.find({ theatre: req.params.theatreId });
      return res.json({ screens });
    }
    const db = readDb();
    const screens = db.screens.filter((s) => s.theatre === req.params.theatreId);
    res.json({ screens });
  } catch (error) {
    next(error);
  }
}

async function updateScreenLayout(req, res, next) {
  try {
    if (getDbStatus().connected) {
      const screen = await Screen.findById(req.params.screenId);
      if (!screen) return res.status(404).json({ message: 'Screen not found.' });
      if (req.body.name) screen.name = req.body.name;
      if (req.body.screenType) screen.screenType = req.body.screenType;
      if (req.body.rowsLayout) screen.rowsLayout = req.body.rowsLayout;
      if (req.body.basePrices) screen.basePrices = req.body.basePrices;
      await screen.save();
      const seats = await generateSeatsForScreen(screen);
      return res.json({ screen, seatsCount: seats.length });
    }

    const db = readDb();
    const screen = db.screens.find((s) => s._id === req.params.screenId);
    if (!screen) return res.status(404).json({ message: 'Screen not found.' });
    if (req.body.name) screen.name = req.body.name;
    if (req.body.screenType) screen.screenType = req.body.screenType;
    if (req.body.rowsLayout) screen.rowsLayout = req.body.rowsLayout;
    if (req.body.basePrices) screen.basePrices = req.body.basePrices;
    const newSeats = buildSeatsList(screen._id, screen.rowsLayout, screen.basePrices);
    db.seats = db.seats.filter((s) => s.screen !== screen._id).concat(newSeats);
    screen.totalSeats = newSeats.length;
    writeDb(db);
    res.json({ screen, seatsCount: newSeats.length });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTheatres,
  getNearbyTheatres,
  reverseGeocode,
  createTheatre,
  updateTheatre,
  createScreen,
  getTheatreScreens,
  updateScreenLayout,
};
