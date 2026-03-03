# 🌍 WeatherApp

A full-stack weather application with interactive maps, user accounts, and place tracking.

## Features

- **Real-time Weather** — Current conditions, 7-day forecast, hourly data (powered by [Open-Meteo](https://open-meteo.com/) — free, no API key needed)
- **Weather Maps** — Interactive Leaflet maps with weather overlays (precipitation, temperature, wind, clouds)
- **User Accounts** — Register/login with encrypted data storage
- **Place Tracking** — Mark and journal every place you've visited with weather snapshots
- **Security** — bcrypt password hashing, AES-256-GCM data encryption, JWT auth, rate limiting, CORS, Helmet

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| Maps | Leaflet.js + react-leaflet |
| Charts | Recharts |
| Routing | React Router v7 |
| Backend | Node.js + Express |
| Database | SQLite (better-sqlite3) |
| Auth | JWT + bcryptjs |
| Encryption | Node.js crypto (AES-256-GCM) |
| Weather API | Open-Meteo (free, no key) |
| Geocoding | Open-Meteo Geocoding + Nominatim |
| Security | Helmet, express-rate-limit |
| Scheduling | node-cron |

## Getting Started

### 1. Clone & Install

```bash
git clone https://github.com/jtrinidad1987/weatherApp.git
cd weatherApp
npm run install:all
```

### 2. Configure Backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:

```env
# Generate with: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
JWT_SECRET=your_64_char_hex_secret

# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=your_32_byte_hex_key

# Optional: Get free key at https://openweathermap.org/api for weather map overlays
OWM_API_KEY=your_key_here

PORT=5000
```

### 3. Run Development Servers

```bash
# From root directory - runs both backend and frontend
npm run dev

# Or separately:
npm run dev:backend   # http://localhost:5000
npm run dev:frontend  # http://localhost:5173
```

### 4. Open the App

Visit **http://localhost:5173**

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/password` | Change password |
| DELETE | `/api/auth/account` | Delete account |

### Weather
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/weather?city=London` | Weather by city |
| GET | `/api/weather?lat=51.5&lon=-0.1` | Weather by coordinates |
| GET | `/api/weather/search?q=Lon` | City autocomplete |

### Places (auth required)
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/places` | Get all visited places |
| POST | `/api/places` | Add a place |
| PUT | `/api/places/:id` | Update place notes |
| DELETE | `/api/places/:id` | Remove a place |
| GET | `/api/places/stats` | Travel statistics |

## Security

- **Passwords**: Hashed with bcrypt (12 salt rounds)
- **User data**: Encrypted with AES-256-GCM before database storage
- **Auth tokens**: JWT with 7-day expiry
- **Rate limiting**: 200 req/15min general, 20 req/15min on auth routes
- **Headers**: Helmet.js security headers
- **SQL**: Parameterized queries (no SQL injection)

## Open Source Libraries

All libraries used are free and open-source:

- [React](https://react.dev/) — MIT
- [Vite](https://vitejs.dev/) — MIT
- [Tailwind CSS](https://tailwindcss.com/) — MIT
- [Leaflet.js](https://leafletjs.com/) — BSD-2-Clause
- [react-leaflet](https://react-leaflet.js.org/) — Hippocratic 2.1
- [Recharts](https://recharts.org/) — MIT
- [React Router](https://reactrouter.com/) — MIT
- [Express](https://expressjs.com/) — MIT
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) — MIT
- [bcryptjs](https://github.com/dcodeIO/bcrypt.js) — MIT
- [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) — MIT
- [axios](https://axios-http.com/) — MIT
- [Helmet](https://helmetjs.github.io/) — MIT
- [node-cron](https://github.com/node-cron/node-cron) — ISC
- [Open-Meteo](https://open-meteo.com/) — CC BY 4.0 (free, no key)
- [OpenStreetMap](https://www.openstreetmap.org/) — ODbL (Nominatim geocoding)
- [Stadia Maps](https://stadiamaps.com/) — Free tier tiles

## License

MIT
