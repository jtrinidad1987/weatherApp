const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// GET /api/places - Get all visited places for user
router.get('/', (req, res) => {
  try {
    const places = db.prepare(`
      SELECT id, city_name, country, lat, lon, notes, visited_at, weather_snapshot
      FROM visited_places
      WHERE user_id = ?
      ORDER BY visited_at DESC
    `).all(req.user.id);

    const parsed = places.map(p => ({
      ...p,
      weatherSnapshot: p.weather_snapshot ? JSON.parse(p.weather_snapshot) : null
    }));

    res.json({ places: parsed, count: parsed.length });
  } catch (error) {
    console.error('Get places error:', error);
    res.status(500).json({ error: 'Failed to fetch places' });
  }
});

// POST /api/places - Add a visited place
router.post('/', (req, res) => {
  try {
    const { cityName, country, lat, lon, notes, weatherSnapshot } = req.body;

    if (!cityName || lat === undefined || lon === undefined) {
      return res.status(400).json({ error: 'City name, latitude, and longitude are required' });
    }

    const parsedLat = parseFloat(lat);
    const parsedLon = parseFloat(lon);

    if (isNaN(parsedLat) || isNaN(parsedLon)) {
      return res.status(400).json({ error: 'Invalid coordinates' });
    }

    // Check if already visited (within ~1km)
    const existing = db.prepare(`
      SELECT id FROM visited_places
      WHERE user_id = ? AND ABS(lat - ?) < 0.01 AND ABS(lon - ?) < 0.01
    `).get(req.user.id, parsedLat, parsedLon);

    if (existing) {
      return res.status(409).json({ error: 'You have already tracked this location' });
    }

    const id = uuidv4();
    db.prepare(`
      INSERT INTO visited_places (id, user_id, city_name, country, lat, lon, notes, weather_snapshot)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      req.user.id,
      cityName,
      country || null,
      parsedLat,
      parsedLon,
      notes || null,
      weatherSnapshot ? JSON.stringify(weatherSnapshot) : null
    );

    const place = db.prepare('SELECT * FROM visited_places WHERE id = ?').get(id);
    res.status(201).json({
      message: 'Place added successfully',
      place: {
        ...place,
        weatherSnapshot: place.weather_snapshot ? JSON.parse(place.weather_snapshot) : null
      }
    });
  } catch (error) {
    console.error('Add place error:', error);
    res.status(500).json({ error: 'Failed to add place' });
  }
});

// PUT /api/places/:id - Update notes for a place
router.put('/:id', (req, res) => {
  try {
    const { notes } = req.body;
    const { id } = req.params;

    const place = db.prepare(
      'SELECT id FROM visited_places WHERE id = ? AND user_id = ?'
    ).get(id, req.user.id);

    if (!place) {
      return res.status(404).json({ error: 'Place not found' });
    }

    db.prepare('UPDATE visited_places SET notes = ? WHERE id = ?').run(notes || null, id);
    const updated = db.prepare('SELECT * FROM visited_places WHERE id = ?').get(id);

    res.json({
      message: 'Place updated',
      place: {
        ...updated,
        weatherSnapshot: updated.weather_snapshot ? JSON.parse(updated.weather_snapshot) : null
      }
    });
  } catch (error) {
    console.error('Update place error:', error);
    res.status(500).json({ error: 'Failed to update place' });
  }
});

// DELETE /api/places/:id - Remove a visited place
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;

    const place = db.prepare(
      'SELECT id FROM visited_places WHERE id = ? AND user_id = ?'
    ).get(id, req.user.id);

    if (!place) {
      return res.status(404).json({ error: 'Place not found' });
    }

    db.prepare('DELETE FROM visited_places WHERE id = ?').run(id);
    res.json({ message: 'Place removed successfully' });
  } catch (error) {
    console.error('Delete place error:', error);
    res.status(500).json({ error: 'Failed to delete place' });
  }
});

// GET /api/places/stats - Get user travel stats
router.get('/stats', (req, res) => {
  try {
    const stats = db.prepare(`
      SELECT
        COUNT(*) as totalPlaces,
        COUNT(DISTINCT country) as totalCountries
      FROM visited_places
      WHERE user_id = ?
    `).get(req.user.id);

    const recentPlaces = db.prepare(`
      SELECT city_name, country, visited_at
      FROM visited_places
      WHERE user_id = ?
      ORDER BY visited_at DESC
      LIMIT 5
    `).all(req.user.id);

    res.json({ stats, recentPlaces });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

module.exports = router;
