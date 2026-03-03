import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import PlacesList from '../components/PlacesList';
import LoadingSpinner from '../components/LoadingSpinner';

export default function PlacesPage() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [sortBy, setSortBy] = useState('date');

  useEffect(() => {
    fetchPlaces();
  }, []);

  const fetchPlaces = async () => {
    setLoading(true);
    try {
      const res = await api.get('/places');
      setPlaces(res.data.places || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = (id) => {
    setPlaces(prev => prev.filter(p => p.id !== id));
  };

  const handleUpdate = (updated) => {
    setPlaces(prev => prev.map(p => p.id === updated.id ? updated : p));
  };

  const handleFlyTo = (coords) => {
    // Navigate to map page with coords - stored in sessionStorage
    sessionStorage.setItem('mapFlyTo', JSON.stringify(coords));
    window.location.href = '/map';
  };

  // Filter and sort
  const filtered = places
    .filter(p =>
      !filter ||
      p.city_name.toLowerCase().includes(filter.toLowerCase()) ||
      (p.country || '').toLowerCase().includes(filter.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'date') return new Date(b.visited_at) - new Date(a.visited_at);
      if (sortBy === 'name') return a.city_name.localeCompare(b.city_name);
      if (sortBy === 'country') return (a.country || '').localeCompare(b.country || '');
      return 0;
    });

  // Stats
  const countries = new Set(places.map(p => p.country).filter(Boolean));

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">My Places</h1>
          <p className="text-white/40 text-sm mt-1">Your weather travel journal</p>
        </div>
        <Link
          to="/"
          className="px-5 py-2.5 bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 rounded-xl border border-blue-400/30 text-sm font-medium transition-all"
        >
          + Add New Place
        </Link>
      </div>

      {/* Stats banner */}
      {places.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          <div className="glass-card p-4 text-center">
            <div className="text-3xl font-bold text-white">{places.length}</div>
            <div className="text-white/40 text-xs mt-1">Total Places</div>
          </div>
          <div className="glass-card p-4 text-center">
            <div className="text-3xl font-bold text-white">{countries.size}</div>
            <div className="text-white/40 text-xs mt-1">Countries</div>
          </div>
          <div className="glass-card p-4 text-center col-span-2 sm:col-span-1">
            <div className="text-xl font-bold text-white">
              {places[0]?.city_name || '—'}
            </div>
            <div className="text-white/40 text-xs mt-1">Most Recent</div>
          </div>
        </div>
      )}

      {/* Filter/sort controls */}
      {places.length > 1 && (
        <div className="flex gap-3 mb-5 flex-wrap">
          <input
            type="text"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            placeholder="Filter places..."
            className="flex-1 min-w-[180px] px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white text-sm placeholder-white/30 focus:outline-none focus:border-blue-400/60 transition-all"
          />
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="px-4 py-2.5 bg-white/10 border border-white/20 rounded-xl text-white text-sm focus:outline-none focus:border-blue-400/60 transition-all"
          >
            <option value="date" style={{ background: '#1e3a5f' }}>Sort: Date</option>
            <option value="name" style={{ background: '#1e3a5f' }}>Sort: Name</option>
            <option value="country" style={{ background: '#1e3a5f' }}>Sort: Country</option>
          </select>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="glass-card border-red-500/30 bg-red-500/10 p-4 mb-5 text-red-300 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex justify-center py-16">
          <LoadingSpinner size="lg" message="Loading your places..." />
        </div>
      ) : (
        <>
          {filter && filtered.length === 0 && places.length > 0 && (
            <div className="text-center py-8 text-white/40">
              No places match "{filter}"
            </div>
          )}
          <PlacesList
            places={filtered}
            onDelete={handleDelete}
            onUpdate={handleUpdate}
            onFlyTo={handleFlyTo}
          />
        </>
      )}
    </div>
  );
}
