import { useState, useRef } from 'react';
import { Upload, Mic, MicOff, Play, RotateCcw, Volume2 } from 'lucide-react';
import { predictAudio } from '../services/api';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import EmotionBadge from '../components/EmotionBadge';
import EmotionChart from '../components/EmotionChart';
import LoadingSpinner from '../components/LoadingSpinner';
import AcousticSpectrum from '../components/AcousticSpectrum';

export default function AudioAnalysis() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState('upload'); // 'upload' | 'record'
  const fileInputRef = useRef(null);
  const recorder = useAudioRecorder();

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await analyze(file);
  };

  const handleRecordStop = () => {
    recorder.stop();
  };

  const analyzeRecording = async () => {
    if (!recorder.audioBlob) return;
    await analyze(recorder.audioBlob);
  };

  const analyze = async (fileOrBlob) => {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await predictAudio(fileOrBlob);
      setResult(data);
    } catch (err) {
      const detail = err.response?.data?.detail || err.message;
      setError(`Analysis failed: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl md:text-3xl">
              Speech Emotion Recognition
            </h1>
            <span className="status-pill text-[10px] py-0.5 px-2 bg-white/[0.04]">
              LogMelCNN Core
            </span>
          </div>
          <p className="text-xs text-[#8c909c]">
            Acoustic feature extraction & emotion inference on 16kHz audio
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="flex w-full rounded-xl border border-white/10 bg-white/[0.04] p-1 sm:w-auto">
          <button
            className={`min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all sm:flex-none sm:px-3 sm:text-xs ${
              mode === 'upload'
                ? 'bg-white text-black font-semibold'
                : 'text-[#8c909c] hover:text-white'
            }`}
            onClick={() => { setMode('upload'); reset(); }}
          >
            <Upload size={13} className="inline mr-1.5" /> File Upload
          </button>
          <button
            className={`min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all sm:flex-none sm:px-3 sm:text-xs ${
              mode === 'record'
                ? 'bg-white text-black font-semibold'
                : 'text-[#8c909c] hover:text-white'
            }`}
            onClick={() => { setMode('record'); reset(); }}
          >
            <Mic size={13} className="inline mr-1.5" /> Live Microphone
          </button>
        </div>
      </div>

      {/* Upload Mode */}
      {mode === 'upload' && (
        <div
          className="mono-card cursor-pointer border-dashed border-white/20 p-6 text-center transition-all hover:border-white/40 sm:p-12"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center mx-auto mb-4 text-white">
            <Upload size={22} />
          </div>
          <p className="text-white font-semibold text-base mb-1">Click to select audio file</p>
          <p className="text-[#717686] text-xs font-mono">WAV, MP3, OGG supported (resampled to 16kHz mono)</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      {/* Record Mode */}
      {mode === 'record' && (
        <div className="mono-card space-y-6 p-5 text-center sm:p-8">
          {!recorder.isRecording && !recorder.audioBlob && (
            <div>
              <button className="btn-white text-xs px-8 py-3.5 shadow-lg shadow-white/10" onClick={recorder.start}>
                <Mic size={16} />
                <span>Start Microphone Recording</span>
              </button>
              {recorder.error && (
                <p className="text-red-400 text-xs mt-3">{recorder.error}</p>
              )}
            </div>
          )}

          {recorder.isRecording && (
            <div className="space-y-4">
              <div className="flex items-center justify-center gap-2">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
                <span className="text-white font-medium text-sm">Recording Speech...</span>
              </div>
              <p className="text-4xl font-mono font-bold text-white tracking-wider">
                {Math.floor(recorder.duration / 60).toString().padStart(2, '0')}:
                {(recorder.duration % 60).toString().padStart(2, '0')}
              </p>
              <button className="btn-danger text-xs px-6 py-2.5" onClick={handleRecordStop}>
                <MicOff size={14} /> Stop Recording
              </button>
            </div>
          )}

          {recorder.isProcessing && (
            <div className="py-4 text-[#a0a4b0] flex items-center justify-center gap-2 text-xs">
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Optimizing 16kHz WAV audio...</span>
            </div>
          )}

          {!recorder.isRecording && !recorder.isProcessing && recorder.audioBlob && (
            <div className="space-y-4">
              <span className="status-pill text-xs text-emerald-400">
                ✓ Audio Capture Complete ({recorder.duration}s)
              </span>
              {recorder.audioUrl && (
                <div className="max-w-md mx-auto pt-2">
                  <audio controls src={recorder.audioUrl} className="w-full" />
                </div>
              )}
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                <button className="btn-white w-full justify-center px-6 py-2.5 text-xs sm:w-auto" onClick={analyzeRecording} disabled={loading}>
                  <Play size={14} className="text-black" /> Analyze Speech Emotion
                </button>
                <button className="btn-outline w-full justify-center px-5 py-2.5 text-xs sm:w-auto" onClick={() => { recorder.start(); setResult(null); }}>
                  <RotateCcw size={14} /> Re-record
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Loading */}
      {loading && <LoadingSpinner text="Running LogMelCNN inference on spectrogram..." />}

      {/* Error */}
      {error && (
        <div className="mono-card p-4 border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Results */}
      {result && result.speech_detected === false ? (
        <div className="mono-card p-6 text-center">
          <h3 className="text-sm font-semibold text-white">No speech detected</h3>
          <p className="mt-2 text-xs text-[#8c909c]">
            No audio emotion estimate is available for this silent sample.
          </p>
        </div>
      ) : result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
          {/* Main Emotion Card */}
          <div className="mono-card p-6 flex flex-col items-center justify-center text-center space-y-4">
            <span className="status-pill text-[10px]">Predicted Emotion</span>
            <EmotionBadge emotion={result.emotion} confidence={result.confidence} size="lg" />
            <p className="text-[11px] text-[#717686] font-mono">
              Duration: {result.duration_seconds}s • 16,000 Hz Mono
            </p>
          </div>

          {/* Full Distribution Bars */}
          <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6 md:col-span-2">
            <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-sm font-semibold text-white">
                LogMelCNN 8-Class Probability Distribution
              </h3>
              <span className="text-[11px] text-[#717686] font-mono">Softmax Scores</span>
            </div>
            <EmotionChart data={result.probabilities} height={220} />
          </div>
        </div>
      )}

      {/* Spectrum Feature Card matching reference */}
      <AcousticSpectrum
        isActive={recorder.isRecording || result !== null}
        audioEmotion={result?.emotion}
        showSpectrum={false}
      />
    </div>
  );
}
