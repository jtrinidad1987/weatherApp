import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { getWindDirection, formatTime, formatDate, formatHour, uvIndexLabel, visibilityLabel } from '../utils/weather';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';

export default function WeatherCard({ data, onPlaceAdded }) {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('current');
  const [addingPlace, setAddingPlace] = useState(false);
  const [placeMsg, setPlaceMsg] = useState('');

  if (!data) return null;

  const { current, hourly, daily, city, country, lat, lon } = data;
  const uv = uvIndexLabel(current.uvIndex);

  const chartData = hourly?.slice(0, 12).map(h => ({
    time: formatHour(h.time),
    temp: h.temperature,
    precip: h.precipProbability
  })) || [];

  const handleAddPlace = async () => {
    if (!isAuthenticated) return;
    setAddingPlace(true);
    setPlaceMsg('');
    try {
      await api.post('/places', {
        cityName: city || 'Unknown',
        country,
        lat,
        lon,
        weatherSnapshot: {
          temperature: current.temperature,
          description: current.description,
          icon: current.icon
        }
      });
      setPlaceMsg('✓ Added to your places!');
      if (onPlaceAdded) onPlaceAdded();
    } catch (err) {
      setPlaceMsg(err.message.includes('already') ? '✓ Already in your places' : `✗ ${err.message}`);
    } finally {
      setAddingPlace(false);
    }
  };

  return (
    <div className="glass-card p-5 fade-in">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold text-white">
            {city || 'Unknown Location'}
            {country && <span className="text-white/50 text-lg ml-2">{country}</span>}
          </h2>
          <p className="text-white/40 text-sm mt-0.5">
            {lat?.toFixed(4)}, {lon?.toFixed(4)}
          </p>
        </div>
        <div className="text-right">
          <div className="text-5xl">{current.icon}</div>
          {data.cached && (
            <span className="text-xs text-yellow-400/70 mt-1 block">cached</span>
          )}
        </div>
      </div>

      {/* Main temp */}
      <div className="flex items-end gap-4 mb-5">
        <div>
          <span className="text-7xl font-light text-white">{current.temperature}°</span>
          <span className="text-white/50 text-2xl">F</span>
        </div>
        <div className="pb-3">
          <p className="text-white font-medium">{current.description}</p>
          <p className="text-white/50 text-sm">Feels like {current.feelsLike}°F</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {[
          { label: 'Humidity', value: `${current.humidity}%`, icon: '💧' },
          { label: 'Wind', value: `${current.windSpeed} mph ${getWindDirection(current.windDirection)}`, icon: '💨' },
          { label: 'Pressure', value: `${current.pressure} hPa`, icon: '🌡' },
          { label: 'UV Index', value: `${current.uvIndex} (${uv.label})`, icon: '☀️', extra: uv.color }
        ].map(stat => (
          <div key={stat.label} className="bg-white/5 rounded-xl p-3">
            <div className="text-lg mb-1">{stat.icon}</div>
            <div className={`font-semibold text-sm ${stat.extra || 'text-white'}`}>{stat.value}</div>
            <div className="text-white/40 text-xs">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {['current', 'hourly', 'daily'].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all capitalize ${
              activeTab === tab
                ? 'bg-blue-500/40 text-blue-200 border border-blue-400/40'
                : 'text-white/50 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'current' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[
            { label: 'Visibility', value: visibilityLabel(current.visibility) },
            { label: 'Precipitation', value: `${current.precipitation || 0}"` },
            { label: 'Timezone', value: data.timezone?.split('/')[1]?.replace('_', ' ') || data.timezone }
          ].map(item => (
            <div key={item.label} className="bg-white/5 rounded-xl p-3">
              <div className="text-white font-medium text-sm">{item.value}</div>
              <div className="text-white/40 text-xs mt-0.5">{item.label}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'hourly' && chartData.length > 0 && (
        <div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="time" tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#1e3a5f', border: '1px solid rgba(96,165,250,0.3)', borderRadius: 8 }}
                  labelStyle={{ color: 'white' }}
                  itemStyle={{ color: '#93c5fd' }}
                />
                <defs>
                  <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="temp" stroke="#3b82f6" fill="url(#tempGrad)" strokeWidth={2} name="Temp °F" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
            {hourly?.slice(0, 12).map((h, i) => (
              <div key={i} className="flex-shrink-0 bg-white/5 rounded-xl p-2 text-center min-w-[60px]">
                <div className="text-white/40 text-xs">{formatHour(h.time)}</div>
                <div className="text-lg my-1">{h.icon}</div>
                <div className="text-white text-sm font-medium">{h.temperature}°</div>
                {h.precipProbability > 0 && (
                  <div className="text-blue-300 text-xs">{h.precipProbability}%</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'daily' && (
        <div className="flex flex-col gap-2">
          {daily?.map((d, i) => (
            <div key={i} className="flex items-center justify-between bg-white/5 rounded-xl px-4 py-3">
              <div className="w-20 text-white/60 text-sm">{i === 0 ? 'Today' : formatDate(d.time)}</div>
              <div className="text-xl">{d.icon}</div>
              <div className="text-white/50 text-sm flex-1 ml-3 hidden sm:block">{d.description}</div>
              <div className="flex items-center gap-2">
                <span className="text-blue-300 text-sm">{d.tempMin}°</span>
                <div className="w-16 h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-orange-400 hidden sm:block" />
                <span className="text-orange-300 text-sm">{d.tempMax}°</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add to places */}
      {isAuthenticated && (
        <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-3">
          <button
            onClick={handleAddPlace}
            disabled={addingPlace}
            className="px-4 py-2 rounded-xl bg-green-500/20 hover:bg-green-500/30 text-green-300 border border-green-500/30 text-sm font-medium transition-all disabled:opacity-50"
          >
            {addingPlace ? '...' : '📍 Mark as Visited'}
          </button>
          {placeMsg && (
            <span className={`text-sm ${placeMsg.startsWith('✓') ? 'text-green-400' : 'text-red-400'}`}>
              {placeMsg}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
