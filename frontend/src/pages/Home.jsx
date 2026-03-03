import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SearchBar from '../components/SearchBar';
import WeatherCard from '../components/WeatherCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';

export default function Home() {
  const { isAuthenticated, user } = useAuth();
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const handleSearch = async (params) => {
    setLoading(true);
    setError('');
    try {
      let url = '/weather?';
      if (params.lat !== undefined && params.lon !== undefined) {
        url += `lat=${params.lat}&lon=${params.lon}`;
      } else {
        url += `city=${encodeURIComponent(params.city)}`;
      }
      const res = await api.get(url);
      setWeather(res.data);
    } catch (err) {
      setError(err.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Hero */}
      {!weather && !loading && (
        <div className="text-center mb-10 fade-in">
          <div className="text-8xl mb-4">🌍</div>
          <h1 className="text-4xl font-bold text-white mb-3">
            Track Weather Everywhere
          </h1>
          <p className="text-white/60 text-lg max-w-xl mx-auto">
            Get real-time weather, view interactive maps with weather overlays,
            and track every place you've explored.
          </p>
          {!isAuthenticated && (
            <div className="mt-6 flex justify-center gap-4">
              <Link
                to="/auth"
                className="px-6 py-3 bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 rounded-xl border border-blue-400/30 font-medium transition-all"
              >
                Create Account
              </Link>
              <Link
                to="/map"
                className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 font-medium transition-all"
              >
                Explore Map
              </Link>
            </div>
          )}
          {isAuthenticated && (
            <p className="mt-4 text-blue-300">
              Welcome back, <span className="font-semibold">{user?.username}</span>! 👋
            </p>
          )}
        </div>
      )}

      {/* Search */}
      <div className="mb-6">
        <SearchBar
          onSearch={handleSearch}
          placeholder="Search any city or click 📍 for your location..."
        />
      </div>

      {/* Error */}
      {error && (
        <div className="glass-card border-red-500/30 bg-red-500/10 p-4 mb-6 text-red-300 text-sm rounded-xl">
          ⚠️ {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" message="Fetching weather data..." />
        </div>
      )}

      {/* Weather card */}
      {!loading && weather && (
        <WeatherCard
          data={weather}
          onPlaceAdded={() => setRefreshKey(k => k + 1)}
        />
      )}

      {/* Features grid */}
      {!weather && !loading && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-12">
          {[
            {
              icon: '🌡',
              title: 'Real-time Weather',
              desc: 'Current conditions, 7-day forecast, and 24-hour hourly data'
            },
            {
              icon: '🗺',
              title: 'Weather Maps',
              desc: 'Interactive maps with precipitation, temperature, wind, and cloud overlays'
            },
            {
              icon: '📍',
              title: 'Track Places',
              desc: 'Mark places you\'ve visited and keep notes with weather snapshots'
            }
          ].map(f => (
            <div key={f.title} className="glass-card p-5 text-center">
              <div className="text-4xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-white/50 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
