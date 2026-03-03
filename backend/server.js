require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const { db } = require('./db/database');

const authRoutes = require('./routes/auth');
const weatherRoutes = require('./routes/weather');
const placesRoutes = require('./routes/places');

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false // Allow frontend to connect
}));

// CORS - allow frontend dev server and production
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { error: 'Too many requests, please try again later' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many auth attempts, please try again later' }
});

app.use('/api/', generalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/places', placesRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Cleanup expired cache every 30 minutes
cron.schedule('*/30 * * * *', () => {
  try {
    const result = db.prepare(
      "DELETE FROM weather_cache WHERE expires_at < datetime('now')"
    ).run();
    if (result.changes > 0) {
      console.log(`Cleaned ${result.changes} expired weather cache entries`);
    }
  } catch (err) {
    console.error('Cache cleanup error:', err);
  }
});

// Cleanup expired sessions every hour
cron.schedule('0 * * * *', () => {
  try {
    db.prepare("DELETE FROM user_sessions WHERE expires_at < datetime('now')").run();
  } catch (err) {
    console.error('Session cleanup error:', err);
  }
});

app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════╗
  ║     WeatherApp Backend Server     ║
  ║     Running on port ${PORT}          ║
  ╚═══════════════════════════════════╝
  `);
});

module.exports = app;
