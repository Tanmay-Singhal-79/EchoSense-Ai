import { useState, useEffect } from 'react';
import {
  Database, Filter, ChevronLeft, ChevronRight,
  Mic, Camera, Layers, X, Clock,
} from 'lucide-react';
import { getHistory } from '../services/api';
import { getEmotionConfig } from '../utils/emotionConfig';
import LoadingSpinner from '../components/LoadingSpinner';

export default function EmotionHistory() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [filters, setFilters] = useState({
    session_type: '',
    emotion: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  const limit = 15;

  useEffect(() => {
    loadHistory();
  }, [page, filters]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const params = {
        limit,
        offset: page * limit,
      };
      if (filters.session_type) params.session_type = filters.session_type;
      if (filters.emotion) params.emotion = filters.emotion;
      const result = await getHistory(params);
      setData(result);
    } catch (err) {
      setError('Could not load history from SQLite database.');
    } finally {
      setLoading(false);
    }
  };

  const totalPages = data ? Math.ceil(data.total / limit) : 0;

  const getTypeIcon = (type) => {
    switch (type) {
      case 'audio': return <Mic size={13} className="text-white/80" />;
      case 'face': return <Camera size={13} className="text-white/80" />;
      case 'multimodal': return <Layers size={13} className="text-white" />;
      default: return <Database size={13} />;
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Emotion Session Database
            </h1>
            <span className="status-pill text-[10px] py-0.5 px-2 bg-white/[0.04]">
              SQLite Store
            </span>
          </div>
          <p className="text-xs text-[#8c909c]">
            Historical inference logs with acoustic & facial predictions
          </p>
        </div>

        <button
          className={`btn-outline text-xs px-3.5 py-2 ${showFilters ? 'bg-white/10 text-white' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter size={13} />
          <span>Filters</span>
        </button>
      </div>

      {/* Filters Card */}
      {showFilters && (
        <div className="mono-card p-4 flex flex-wrap gap-4 items-center animate-fadeIn border-white/15">
          <div>
            <label className="text-[11px] text-[#717686] block mb-1 font-mono">Modality</label>
            <select
              value={filters.session_type}
              onChange={(e) => { setFilters({ ...filters, session_type: e.target.value }); setPage(0); }}
              className="bg-[#131418] border border-white/10 rounded-xl px-3 py-1.5 text-white text-xs outline-none"
            >
              <option value="">All Modalities</option>
              <option value="audio">Audio Only</option>
              <option value="face">Face Only</option>
              <option value="multimodal">Multimodal</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] text-[#717686] block mb-1 font-mono">Emotion</label>
            <select
              value={filters.emotion}
              onChange={(e) => { setFilters({ ...filters, emotion: e.target.value }); setPage(0); }}
              className="bg-[#131418] border border-white/10 rounded-xl px-3 py-1.5 text-white text-xs outline-none"
            >
              <option value="">All Emotions</option>
              {['Neutral', 'Calm', 'Happy', 'Sad', 'Angry', 'Fearful', 'Disgust', 'Surprised'].map((em) => (
                <option key={em} value={em}>{em}</option>
              ))}
            </select>
          </div>

          {(filters.session_type || filters.emotion) && (
            <button
              className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1 self-end pb-1.5"
              onClick={() => { setFilters({ session_type: '', emotion: '' }); setPage(0); }}
            >
              <X size={12} /> Clear Filters
            </button>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && <LoadingSpinner text="Querying session database..." />}

      {/* Error */}
      {error && (
        <div className="mono-card p-4 border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Table */}
      {!loading && data && (
        <div className="mono-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-white/[0.03] text-[#717686] uppercase tracking-wider text-[10px] border-b border-white/5">
                <tr>
                  <th className="py-3 px-4">Session ID</th>
                  <th className="py-3 px-4">Modality</th>
                  <th className="py-3 px-4">Dominant Emotion</th>
                  <th className="py-3 px-4">Audio Emotion</th>
                  <th className="py-3 px-4">Face Emotion</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {data.sessions.map((s) => {
                  const dominant = s.dominant_emotion || s.fusion_emotion || s.face_emotion || s.audio_emotion || 'Neutral';
                  const config = getEmotionConfig(dominant);
                  const displayDate = s.timestamp || s.created_at;
                  return (
                    <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4 text-[#8c909c]">#{s.id}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.04] text-white/90">
                          {getTypeIcon(s.session_type)}
                          <span className="capitalize">{s.session_type}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 font-bold text-white">
                          <span>{config.emoji}</span>
                          <span>{dominant}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#8c909c]">
                        {s.audio_emotion ? `${s.audio_emotion} (${Math.round(s.audio_confidence || 0)}%)` : '—'}
                      </td>
                      <td className="py-3 px-4 text-[#8c909c]">
                        {s.face_emotion ? `${s.face_emotion} (${Math.round(s.face_confidence || 0)}%)` : '—'}
                      </td>
                      <td className="py-3 px-4 text-[#717686] text-[11px]">
                        {displayDate ? new Date(displayDate).toLocaleString() : '—'}
                      </td>
                    </tr>
                  );
                })}
                {data.sessions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#717686]">
                      No sessions recorded yet. Run live detection or upload audio/images to populate history.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-white/5 flex items-center justify-between text-xs">
              <span className="text-[#717686] font-mono">
                Showing {page * limit + 1}–{Math.min((page + 1) * limit, data.total)} of {data.total}
              </span>
              <div className="flex gap-2">
                <button
                  className="btn-outline text-xs px-2.5 py-1"
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="px-3 py-1 font-mono text-white text-xs">
                  {page + 1} / {totalPages}
                </span>
                <button
                  className="btn-outline text-xs px-2.5 py-1"
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
