const express = require('express');
const axios = require('axios');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../db/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Open-Meteo: completely free, no API key needed
const OPEN_METEO_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const REVERSE_GEOCODING_URL = 'https://nominatim.openstreetmap.org/reverse';
const CACHE_TTL_MINUTES = 30;

function weatherCodeToDescription(code) {
  const codes = {
    0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Foggy', 48: 'Icy fog',
    51: 'Light drizzle', 53: 'Moderate drizzle', 55: 'Heavy drizzle',
    61: 'Slight rain', 63: 'Moderate rain', 65: 'Heavy rain',
    71: 'Slight snow', 73: 'Moderate snow', 75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight showers', 81: 'Moderate showers', 82: 'Violent showers',
    85: 'Slight snow showers', 86: 'Heavy snow showers',
    95: 'Thunderstorm', 96: 'Thunderstorm with hail', 99: 'Thunderstorm with heavy hail'
  };
  return codes[code] || 'Unknown';
}

function weatherCodeToIcon(code) {
  if (code === 0 || code === 1) return '☀️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code <= 48) return '🌫️';
  if (code <= 55) return '🌦️';
  if (code <= 65) return '🌧️';
  if (code <= 77) return '🌨️';
  if (code <= 82) return '🌧️';
  if (code <= 86) return '🌨️';
  return '⛈️';
}

async function getCachedWeather(lat, lon) {
  const cached = db.prepare(`
    SELECT weather_data FROM weather_cache
    WHERE lat = ? AND lon = ? AND expires_at > datetime('now')
    ORDER BY fetched_at DESC LIMIT 1
  `).get(Math.round(lat * 100) / 100, Math.round(lon * 100) / 100);

  return cached ? JSON.parse(cached.weather_data) : null;
}

async function fetchWeatherFromAPI(lat, lon, cityName = null, country = null) {
  const response = await axios.get(OPEN_METEO_URL, {
    params: {
      latitude: lat,
      longitude: lon,
      current: [
        'temperature_2m', 'relative_humidity_2m', 'apparent_temperature',
        'weather_code', 'wind_speed_10m', 'wind_direction_10m',
        'surface_pressure', 'visibility', 'precipitation', 'uv_index'
      ].join(','),
      hourly: [
        'temperature_2m', 'weather_code', 'precipitation_probability',
        'wind_speed_10m'
      ].join(','),
      daily: [
        'weather_code', 'temperature_2m_max', 'temperature_2m_min',
        'precipitation_sum', 'wind_speed_10m_max', 'sunrise', 'sunset'
      ].join(','),
      temperature_unit: 'fahrenheit',
      wind_speed_unit: 'mph',
      precipitation_unit: 'inch',
      timezone: 'auto',
      forecast_days: 7
    }
  });

  const data = response.data;
  const current = data.current;

  const weatherData = {
    city: cityName,
    country: country,
    lat,
    lon,
    timezone: data.timezone,
    current: {
      temperature: Math.round(current.temperature_2m),
      feelsLike: Math.round(current.apparent_temperature),
      humidity: current.relative_humidity_2m,
      weatherCode: current.weather_code,
      description: weatherCodeToDescription(current.weather_code),
      icon: weatherCodeToIcon(current.weather_code),
      windSpeed: Math.round(current.wind_speed_10m),
      windDirection: current.wind_direction_10m,
      pressure: Math.round(current.surface_pressure),
      visibility: current.visibility,
      precipitation: current.precipitation,
      uvIndex: current.uv_index
    },
    hourly: data.hourly.time.slice(0, 24).map((time, i) => ({
      time,
      temperature: Math.round(data.hourly.temperature_2m[i]),
      weatherCode: data.hourly.weather_code[i],
      icon: weatherCodeToIcon(data.hourly.weather_code[i]),
      precipProbability: data.hourly.precipitation_probability[i],
      windSpeed: Math.round(data.hourly.wind_speed_10m[i])
    })),
    daily: data.daily.time.map((time, i) => ({
      time,
      weatherCode: data.daily.weather_code[i],
      description: weatherCodeToDescription(data.daily.weather_code[i]),
      icon: weatherCodeToIcon(data.daily.weather_code[i]),
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      tempMin: Math.round(data.daily.temperature_2m_min[i]),
      precipitation: data.daily.precipitation_sum[i],
      windSpeed: Math.round(data.daily.wind_speed_10m_max[i]),
      sunrise: data.daily.sunrise[i],
      sunset: data.daily.sunset[i]
    })),
    fetchedAt: new Date().toISOString()
  };

  // Cache the result
  const roundedLat = Math.round(lat * 100) / 100;
  const roundedLon = Math.round(lon * 100) / 100;
  const expiresAt = new Date(Date.now() + CACHE_TTL_MINUTES * 60000).toISOString();

  db.prepare(`
    INSERT OR REPLACE INTO weather_cache (id, lat, lon, city_name, country, weather_data, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(uuidv4(), roundedLat, roundedLon, cityName, country, JSON.stringify(weatherData), expiresAt);

  return weatherData;
}

// GET /api/weather?lat=&lon=
router.get('/', async (req, res) => {
  try {
    const { lat, lon, city } = req.query;

    let latitude, longitude, cityName, country;

    if (city) {
      // Geocode city name
      const geoRes = await axios.get(GEOCODING_URL, {
        params: { name: city, count: 1, language: 'en', format: 'json' }
      });

      if (!geoRes.data.results || geoRes.data.results.length === 0) {
        return res.status(404).json({ error: 'City not found' });
      }

      const place = geoRes.data.results[0];
      latitude = place.latitude;
      longitude = place.longitude;
      cityName = place.name;
      country = place.country_code?.toUpperCase();
    } else if (lat && lon) {
      latitude = parseFloat(lat);
      longitude = parseFloat(lon);

      // Reverse geocode coordinates
      try {
        const revRes = await axios.get(REVERSE_GEOCODING_URL, {
          params: { lat: latitude, lon: longitude, format: 'json' },
          headers: { 'User-Agent': 'WeatherApp/1.0' }
        });
        cityName = revRes.data.address?.city ||
                   revRes.data.address?.town ||
                   revRes.data.address?.village ||
                   revRes.data.name;
        country = revRes.data.address?.country_code?.toUpperCase();
      } catch {
        cityName = 'Unknown Location';
      }
    } else {
      return res.status(400).json({ error: 'Provide either city name or lat/lon coordinates' });
    }

    // Try cache first
    const cached = await getCachedWeather(latitude, longitude);
    if (cached) {
      return res.json({ ...cached, cached: true });
    }

    const weatherData = await fetchWeatherFromAPI(latitude, longitude, cityName, country);
    res.json(weatherData);
  } catch (error) {
    console.error('Weather fetch error:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// GET /api/weather/search?q=cityname
router.get('/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.status(400).json({ error: 'Query must be at least 2 characters' });
    }

    const response = await axios.get(GEOCODING_URL, {
      params: { name: q, count: 8, language: 'en', format: 'json' }
    });

    const results = (response.data.results || []).map(r => ({
      name: r.name,
      country: r.country,
      countryCode: r.country_code?.toUpperCase(),
      state: r.admin1,
      lat: r.latitude,
      lon: r.longitude
    }));

    res.json({ results });
  } catch (error) {
    console.error('Search error:', error.message);
    res.status(500).json({ error: 'Search failed' });
  }
});

// GET /api/weather/owm-key - Returns OWM API key for map tiles (public, only key)
router.get('/owm-key', (req, res) => {
  res.json({ key: process.env.OWM_API_KEY || '' });
});

module.exports = router;
