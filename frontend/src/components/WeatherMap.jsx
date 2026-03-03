import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, LayersControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import api from '../utils/api';

// Fix default marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png'
});

// Custom weather marker
function createWeatherIcon(icon, temp) {
  return L.divIcon({
    html: `<div style="
      background: rgba(15,23,42,0.85);
      border: 2px solid rgba(96,165,250,0.6);
      border-radius: 12px;
      padding: 4px 8px;
      color: white;
      font-size: 12px;
      white-space: nowrap;
      backdrop-filter: blur(8px);
      font-family: system-ui;
      font-weight: 600;
      display: flex;
      align-items: center;
      gap: 4px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.4);
    ">
      <span>${icon}</span>
      <span>${temp}°F</span>
    </div>`,
    className: '',
    iconAnchor: [40, 20]
  });
}

// Visited place marker
function createVisitedIcon() {
  return L.divIcon({
    html: `<div style="
      background: rgba(34,197,94,0.2);
      border: 2px solid rgba(34,197,94,0.7);
      border-radius: 50%;
      width: 16px;
      height: 16px;
      box-shadow: 0 0 10px rgba(34,197,94,0.5);
    "></div>`,
    className: '',
    iconAnchor: [8, 8]
  });
}

// Map click handler component
function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click: (e) => {
      if (onMapClick) onMapClick(e.latlng);
    }
  });
  return null;
}

// Fly-to component
function MapController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo(center, zoom || 10, { duration: 1.5 });
    }
  }, [center, zoom, map]);
  return null;
}

const OWM_LAYERS = [
  { id: 'precipitation_new', label: '🌧 Precipitation' },
  { id: 'temp_new', label: '🌡 Temperature' },
  { id: 'wind_new', label: '💨 Wind Speed' },
  { id: 'clouds_new', label: '☁️ Cloud Cover' }
];

export default function WeatherMap({
  center = [39.8283, -98.5795],
  zoom = 4,
  markers = [],
  visitedPlaces = [],
  onLocationClick,
  flyTo
}) {
  const [owmKey, setOwmKey] = useState('');
  const [activeOverlay, setActiveOverlay] = useState(null);
  const [clickWeather, setClickWeather] = useState(null);
  const [loadingClick, setLoadingClick] = useState(false);

  useEffect(() => {
    api.get('/weather/owm-key').then(r => setOwmKey(r.data.key || '')).catch(() => {});
  }, []);

  const handleMapClick = useCallback(async (latlng) => {
    if (onLocationClick) {
      onLocationClick(latlng);
    }
    setLoadingClick(true);
    setClickWeather(null);
    try {
      const res = await api.get(`/weather?lat=${latlng.lat}&lon=${latlng.lng}`);
      setClickWeather({ ...res.data, latlng });
    } catch {
      setClickWeather(null);
    } finally {
      setLoadingClick(false);
    }
  }, [onLocationClick]);

  return (
    <div className="relative w-full h-full rounded-xl overflow-hidden" style={{ minHeight: 400 }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: '100%', height: '100%', minHeight: 400 }}
        className="rounded-xl"
      >
        {/* Base map */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Dark overlay for style */}
        <TileLayer
          url="https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://stadiamaps.com/">Stadia Maps</a>'
          opacity={0.6}
        />

        {/* OWM weather overlay */}
        {owmKey && activeOverlay && (
          <TileLayer
            url={`https://tile.openweathermap.org/map/${activeOverlay}/{z}/{x}/{y}.png?appid=${owmKey}`}
            attribution='&copy; <a href="https://openweathermap.org">OpenWeatherMap</a>'
            opacity={0.6}
          />
        )}

        {/* Fallback: precipitation from open-meteo tiles if no OWM key */}
        {!owmKey && activeOverlay === 'precipitation_new' && (
          <TileLayer
            url="https://maps.rain.app/tiles/rain/{z}/{x}/{y}.png"
            opacity={0.5}
          />
        )}

        {/* Searched location markers */}
        {markers.map((m, i) => (
          <Marker
            key={i}
            position={[m.lat, m.lon]}
            icon={m.weather ? createWeatherIcon(m.weather.current.icon, m.weather.current.temperature) : new L.Icon.Default()}
          >
            <Popup>
              <div className="text-white min-w-[160px]">
                <div className="font-bold text-base">{m.city || 'Location'}</div>
                {m.weather && (
                  <>
                    <div className="text-2xl my-1">{m.weather.current.icon}</div>
                    <div className="font-semibold">{m.weather.current.temperature}°F</div>
                    <div className="text-white/70 text-sm">{m.weather.current.description}</div>
                    <div className="text-white/50 text-xs mt-1">
                      💧 {m.weather.current.humidity}% · 💨 {m.weather.current.windSpeed} mph
                    </div>
                  </>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Visited places markers */}
        {visitedPlaces.map((p, i) => (
          <Marker
            key={`visited-${i}`}
            position={[p.lat, p.lon]}
            icon={createVisitedIcon()}
          >
            <Popup>
              <div className="text-white">
                <div className="font-bold">📍 {p.city_name}</div>
                {p.country && <div className="text-white/60 text-sm">{p.country}</div>}
                {p.weatherSnapshot && (
                  <div className="mt-1 text-sm">
                    {p.weatherSnapshot.icon} {p.weatherSnapshot.temperature}°F — {p.weatherSnapshot.description}
                  </div>
                )}
                {p.notes && <div className="text-white/60 text-xs mt-1 italic">{p.notes}</div>}
                <div className="text-white/40 text-xs mt-1">
                  Visited: {new Date(p.visited_at).toLocaleDateString()}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Click weather popup */}
        {clickWeather && clickWeather.latlng && (
          <Marker position={[clickWeather.latlng.lat, clickWeather.latlng.lng]}>
            <Popup>
              <div className="text-white min-w-[160px]">
                <div className="font-bold">{clickWeather.city || 'Location'}</div>
                <div className="text-2xl my-1">{clickWeather.current.icon}</div>
                <div className="font-semibold">{clickWeather.current.temperature}°F</div>
                <div className="text-white/70 text-sm">{clickWeather.current.description}</div>
              </div>
            </Popup>
          </Marker>
        )}

        <MapClickHandler onMapClick={handleMapClick} />
        {flyTo && <MapController center={[flyTo.lat, flyTo.lon]} zoom={10} />}
      </MapContainer>

      {/* Overlay controls */}
      <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1">
        {OWM_LAYERS.map(layer => (
          <button
            key={layer.id}
            onClick={() => setActiveOverlay(activeOverlay === layer.id ? null : layer.id)}
            title={owmKey ? layer.label : `${layer.label} (requires OWM API key)`}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
              activeOverlay === layer.id
                ? 'bg-blue-500/80 border-blue-400 text-white'
                : 'bg-black/60 border-white/20 text-white/70 hover:text-white hover:bg-black/80'
            }`}
          >
            {layer.label}
          </button>
        ))}
      </div>

      {/* Loading indicator */}
      {loadingClick && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-black/70 rounded-lg px-4 py-2 text-white/80 text-sm backdrop-blur-sm">
          Fetching weather...
        </div>
      )}
    </div>
  );
}
