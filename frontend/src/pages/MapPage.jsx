import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import WeatherMap from '../components/WeatherMap';
import WeatherCard from '../components/WeatherCard';
import SearchBar from '../components/SearchBar';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';

export default function MapPage() {
  const { isAuthenticated } = useAuth();
  const [markers, setMarkers] = useState([]);
  const [visitedPlaces, setVisitedPlaces] = useState([]);
  const [selectedWeather, setSelectedWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [flyTo, setFlyTo] = useState(null);
  const [showVisited, setShowVisited] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      api.get('/places').then(r => setVisitedPlaces(r.data.places || [])).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleSearch = async (params) => {
    setLoading(true);
    try {
      let url = '/weather?';
      if (params.lat !== undefined && params.lon !== undefined) {
        url += `lat=${params.lat}&lon=${params.lon}`;
      } else {
        url += `city=${encodeURIComponent(params.city)}`;
      }
      const res = await api.get(url);
      const data = res.data;

      setSelectedWeather(data);
      setFlyTo({ lat: data.lat, lon: data.lon });

      // Add or update marker
      setMarkers(prev => {
        const existing = prev.findIndex(m =>
          Math.abs(m.lat - data.lat) < 0.01 && Math.abs(m.lon - data.lon) < 0.01
        );
        const newMarker = {
          lat: data.lat,
          lon: data.lon,
          city: data.city,
          weather: data
        };
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = newMarker;
          return updated;
        }
        return [...prev, newMarker];
      });
    } catch (err) {
      console.error('Map search error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-5 flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-white">Weather Map</h1>
          <p className="text-white/40 text-sm mt-0.5">
            Click anywhere on the map for weather · Search to fly to a location
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              onClick={() => setShowVisited(!showVisited)}
              className={`px-4 py-2 rounded-xl text-sm border transition-all ${
                showVisited
                  ? 'bg-green-500/30 text-green-300 border-green-500/30'
                  : 'bg-white/10 text-white/50 border-white/20'
              }`}
            >
              📍 {showVisited ? 'Visited Shown' : 'Visited Hidden'}
            </button>
          )}
          {markers.length > 0 && (
            <button
              onClick={() => { setMarkers([]); setSelectedWeather(null); }}
              className="px-4 py-2 rounded-xl text-sm bg-white/10 text-white/50 hover:text-white border border-white/20 transition-all"
            >
              Clear Markers
            </button>
          )}
        </div>
      </div>

      {/* Search bar */}
      <div className="mb-4">
        <SearchBar onSearch={handleSearch} placeholder="Search city to view on map..." />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Map - takes 2/3 on large screens */}
        <div className="lg:col-span-2 h-[500px] lg:h-[600px]">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 rounded-xl pointer-events-none">
              <LoadingSpinner message="Loading..." />
            </div>
          )}
          <WeatherMap
            markers={markers}
            visitedPlaces={showVisited ? visitedPlaces : []}
            flyTo={flyTo}
            onLocationClick={() => {}} // handled inside WeatherMap
          />
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-4 overflow-y-auto max-h-[600px] pr-1">
          {selectedWeather ? (
            <WeatherCard
              data={selectedWeather}
              onPlaceAdded={() => {
                if (isAuthenticated) {
                  api.get('/places').then(r => setVisitedPlaces(r.data.places || [])).catch(() => {});
                }
              }}
            />
          ) : (
            <div className="glass-card p-6 text-center text-white/40">
              <div className="text-4xl mb-3">🌍</div>
              <p>Search a city or click on the map to see weather details</p>
            </div>
          )}

          {/* Overlay legend */}
          <div className="glass-card p-4">
            <h3 className="text-white font-medium mb-3 text-sm">Map Overlays</h3>
            <div className="flex flex-col gap-2 text-sm text-white/60">
              <div className="flex items-center gap-2">
                <span>🌧</span> <span>Precipitation</span>
              </div>
              <div className="flex items-center gap-2">
                <span>🌡</span> <span>Temperature</span>
              </div>
              <div className="flex items-center gap-2">
                <span>💨</span> <span>Wind Speed</span>
              </div>
              <div className="flex items-center gap-2">
                <span>☁️</span> <span>Cloud Cover</span>
              </div>
              <p className="text-xs text-white/30 mt-2">
                Use overlay buttons in the top-right of the map.
                OWM overlays require an API key in the backend .env file.
              </p>
            </div>
          </div>

          {/* Visited places summary */}
          {isAuthenticated && visitedPlaces.length > 0 && (
            <div className="glass-card p-4">
              <h3 className="text-white font-medium mb-3 text-sm">
                📍 Your Places ({visitedPlaces.length})
              </h3>
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {visitedPlaces.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setFlyTo({ lat: p.lat, lon: p.lon })}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-all text-left"
                  >
                    <span className="text-white text-sm">{p.city_name}</span>
                    <span className="text-white/40 text-xs">{p.country}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
