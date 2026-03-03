import React, { useState } from 'react';
import api from '../utils/api';

export default function PlacesList({ places, onDelete, onUpdate, onFlyTo }) {
  const [editingId, setEditingId] = useState(null);
  const [noteInput, setNoteInput] = useState('');
  const [loading, setLoading] = useState(null);

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this place?')) return;
    setLoading(id);
    try {
      await api.delete(`/places/${id}`);
      if (onDelete) onDelete(id);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(null);
    }
  };

  const handleEdit = (place) => {
    setEditingId(place.id);
    setNoteInput(place.notes || '');
  };

  const handleSave = async (id) => {
    setLoading(id);
    try {
      const res = await api.put(`/places/${id}`, { notes: noteInput });
      if (onUpdate) onUpdate(res.data.place);
      setEditingId(null);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(null);
    }
  };

  if (!places || places.length === 0) {
    return (
      <div className="text-center py-12 text-white/40">
        <div className="text-5xl mb-3">🗺️</div>
        <p className="text-lg">No places tracked yet</p>
        <p className="text-sm mt-1">Search for a location and click "Mark as Visited"</p>
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {places.map((place) => (
        <div key={place.id} className="glass-card p-4 fade-in">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-white">{place.city_name}</h3>
                {place.country && (
                  <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full text-white/60">
                    {place.country}
                  </span>
                )}
                {place.weatherSnapshot && (
                  <span className="text-sm">
                    {place.weatherSnapshot.icon} {place.weatherSnapshot.temperature}°F
                  </span>
                )}
              </div>
              <div className="text-white/40 text-xs mt-1">
                📅 {new Date(place.visited_at).toLocaleDateString([], {
                  year: 'numeric', month: 'long', day: 'numeric'
                })}
                {' · '}
                🌐 {place.lat.toFixed(3)}, {place.lon.toFixed(3)}
              </div>

              {editingId === place.id ? (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={e => setNoteInput(e.target.value)}
                    placeholder="Add a note..."
                    className="flex-1 px-3 py-1.5 bg-white/10 border border-white/20 rounded-lg text-white text-sm placeholder-white/30 focus:outline-none focus:border-blue-400/60"
                  />
                  <button
                    onClick={() => handleSave(place.id)}
                    disabled={loading === place.id}
                    className="px-3 py-1.5 bg-green-500/30 text-green-300 rounded-lg text-sm hover:bg-green-500/40 transition-all"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="px-3 py-1.5 bg-white/10 text-white/60 rounded-lg text-sm hover:bg-white/20 transition-all"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                place.notes && (
                  <p className="mt-1.5 text-white/60 text-sm italic">"{place.notes}"</p>
                )
              )}
            </div>

            <div className="flex gap-1.5 flex-shrink-0">
              {onFlyTo && (
                <button
                  onClick={() => onFlyTo({ lat: place.lat, lon: place.lon })}
                  className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-blue-300 transition-all"
                  title="View on map"
                >
                  🗺️
                </button>
              )}
              <button
                onClick={() => handleEdit(place)}
                className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-yellow-300 transition-all"
                title="Edit notes"
              >
                ✏️
              </button>
              <button
                onClick={() => handleDelete(place.id)}
                disabled={loading === place.id}
                className="p-2 rounded-lg hover:bg-red-500/20 text-white/50 hover:text-red-300 transition-all"
                title="Remove place"
              >
                🗑️
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
