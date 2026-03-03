import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../utils/api';

export default function SearchBar({ onSearch, onLocationSelect, placeholder = 'Search city...' }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locating, setLocating] = useState(false);
  const debounceRef = useRef(null);
  const wrapperRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Debounced search
  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/weather/search?q=${encodeURIComponent(query)}`);
        setResults(res.data.results || []);
        setShowDropdown(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleSelect = (result) => {
    setQuery(`${result.name}, ${result.country || ''}`);
    setShowDropdown(false);
    setResults([]);
    if (onLocationSelect) onLocationSelect(result);
    if (onSearch) onSearch({ lat: result.lat, lon: result.lon, city: result.name });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim() && onSearch) {
      onSearch({ city: query.trim() });
      setShowDropdown(false);
    }
  };

  const handleGeolocate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (onSearch) onSearch({ lat: latitude, lon: longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 10000 }
    );
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
            placeholder={placeholder}
            className="w-full px-4 py-3 pr-10 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-blue-400/60 focus:bg-white/15 transition-all text-sm"
          />
          {loading && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
            </div>
          )}
        </div>
        <button
          type="submit"
          className="px-5 py-3 bg-blue-500/30 hover:bg-blue-500/50 text-blue-200 rounded-xl border border-blue-400/30 transition-all font-medium text-sm"
        >
          Search
        </button>
        <button
          type="button"
          onClick={handleGeolocate}
          disabled={locating}
          title="Use my location"
          className="px-4 py-3 bg-white/10 hover:bg-white/20 rounded-xl border border-white/20 transition-all text-lg disabled:opacity-50"
        >
          {locating ? '...' : '📍'}
        </button>
      </form>

      {/* Dropdown results */}
      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 glass-card rounded-xl overflow-hidden shadow-2xl">
          {results.map((r, i) => (
            <button
              key={i}
              onClick={() => handleSelect(r)}
              className="w-full px-4 py-3 text-left hover:bg-white/10 transition-colors flex items-center justify-between border-b border-white/5 last:border-0"
            >
              <div>
                <span className="text-white font-medium text-sm">{r.name}</span>
                {r.state && <span className="text-white/50 text-sm">, {r.state}</span>}
              </div>
              <span className="text-white/40 text-xs">{r.country}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
