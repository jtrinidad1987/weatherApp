import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import WeatherCard from '../components/WeatherCard';
import SearchBar from '../components/SearchBar';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');
  const [changingPw, setChangingPw] = useState(false);
  const [pwForm, setPwForm] = useState({ current: '', newPw: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState('');

  useEffect(() => {
    api.get('/places/stats').then(r => setStats(r.data)).catch(() => {});
    // Auto-get user's current weather
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const res = await api.get(`/weather?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
            setWeather(res.data);
          } catch {}
        },
        () => {}
      );
    }
  }, []);

  const handleSearch = async (params) => {
    setWeatherLoading(true);
    setWeatherError('');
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
      setWeatherError(err.message);
    } finally {
      setWeatherLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPw !== pwForm.confirm) {
      return setPwMsg('Passwords do not match');
    }
    try {
      await api.put('/auth/password', {
        currentPassword: pwForm.current,
        newPassword: pwForm.newPw
      });
      setPwMsg('✓ Password updated successfully');
      setPwForm({ current: '', newPw: '', confirm: '' });
    } catch (err) {
      setPwMsg(`✗ ${err.message}`);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-white/50 mt-1">Welcome, <span className="text-blue-300">{user?.username}</span></p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          {[
            { icon: '📍', label: 'Places Visited', value: stats.stats?.totalPlaces || 0 },
            { icon: '🌍', label: 'Countries', value: stats.stats?.totalCountries || 0 },
            { icon: '🗓', label: 'Member Since', value: new Date(user?.created_at || Date.now()).toLocaleDateString([], { month: 'short', year: 'numeric' }) },
            { icon: '🌤', label: 'Weather Checks', value: '∞' }
          ].map(s => (
            <div key={s.label} className="glass-card p-4 text-center">
              <div className="text-3xl mb-1">{s.icon}</div>
              <div className="text-2xl font-bold text-white">{s.value}</div>
              <div className="text-white/40 text-xs mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Recent places */}
      {stats?.recentPlaces?.length > 0 && (
        <div className="glass-card p-5 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Recent Places</h2>
            <Link to="/places" className="text-sm text-blue-300 hover:text-blue-200">View all →</Link>
          </div>
          <div className="flex flex-col gap-2">
            {stats.recentPlaces.map((p, i) => (
              <div key={i} className="flex items-center justify-between bg-white/5 rounded-xl px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <span className="text-green-400">📍</span>
                  <span className="text-white font-medium text-sm">{p.city_name}</span>
                  {p.country && <span className="text-white/40 text-xs">{p.country}</span>}
                </div>
                <span className="text-white/40 text-xs">
                  {new Date(p.visited_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weather search */}
      <div className="glass-card p-5 mb-8">
        <h2 className="text-lg font-semibold text-white mb-4">Check Weather</h2>
        <SearchBar onSearch={handleSearch} placeholder="Search a city..." />
        {weatherError && <p className="text-red-400 text-sm mt-3">⚠️ {weatherError}</p>}
        {weatherLoading && (
          <div className="flex justify-center py-8">
            <LoadingSpinner message="Loading weather..." />
          </div>
        )}
        {!weatherLoading && weather && (
          <div className="mt-5">
            <WeatherCard
              data={weather}
              onPlaceAdded={() => api.get('/places/stats').then(r => setStats(r.data)).catch(() => {})}
            />
          </div>
        )}
      </div>

      {/* Account settings */}
      <div className="glass-card p-5">
        <h2 className="text-lg font-semibold text-white mb-4">Account Settings</h2>
        <div className="flex gap-4 flex-wrap">
          <button
            onClick={() => setChangingPw(!changingPw)}
            className="px-4 py-2 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 rounded-xl border border-yellow-500/30 text-sm transition-all"
          >
            🔑 Change Password
          </button>
          <Link
            to="/places"
            className="px-4 py-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-xl border border-blue-500/30 text-sm transition-all"
          >
            📍 Manage Places
          </Link>
        </div>

        {changingPw && (
          <form onSubmit={handlePasswordChange} className="mt-5 flex flex-col gap-3 max-w-sm">
            {[
              { name: 'current', label: 'Current Password', ph: '••••••••', ac: 'current-password' },
              { name: 'newPw', label: 'New Password', ph: 'min 8 chars', ac: 'new-password' },
              { name: 'confirm', label: 'Confirm New Password', ph: '••••••••', ac: 'new-password' }
            ].map(f => (
              <div key={f.name}>
                <label className="text-white/60 text-sm mb-1 block">{f.label}</label>
                <input
                  type="password"
                  value={pwForm[f.name]}
                  onChange={e => setPwForm(p => ({ ...p, [f.name]: e.target.value }))}
                  placeholder={f.ph}
                  autoComplete={f.ac}
                  required
                  className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:border-blue-400/60 transition-all"
                />
              </div>
            ))}
            <button
              type="submit"
              className="py-2.5 bg-yellow-500/30 hover:bg-yellow-500/40 text-yellow-200 rounded-xl border border-yellow-500/30 text-sm font-medium transition-all"
            >
              Update Password
            </button>
            {pwMsg && (
              <p className={`text-sm ${pwMsg.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>
                {pwMsg}
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
