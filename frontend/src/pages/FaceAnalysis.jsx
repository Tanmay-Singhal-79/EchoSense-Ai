import { useState, useRef } from 'react';
import { Upload, Camera, Video, RotateCcw } from 'lucide-react';
import { predictFace } from '../services/api';
import { useWebcam } from '../hooks/useWebcam';
import EmotionBadge from '../components/EmotionBadge';
import EmotionChart from '../components/EmotionChart';
import FaceMeshOverlay from '../components/FaceMeshOverlay';
import LoadingSpinner from '../components/LoadingSpinner';

export default function FaceAnalysis() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState('upload'); // 'upload' | 'webcam'
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);
  const webcam = useWebcam();

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    await analyze(file);
  };

  const captureAndAnalyze = async () => {
    const blob = await webcam.captureFrame();
    if (!blob) return;
    setPreview(URL.createObjectURL(blob));
    await analyze(blob);
  };

  const analyze = async (fileOrBlob) => {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await predictFace(fileOrBlob);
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
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl md:text-3xl">
              Facial Emotion Recognition
            </h1>
            <span className="status-pill text-[10px] py-0.5 px-2 bg-white/[0.04]">
              DeepFace Vision
            </span>
          </div>
          <p className="text-xs text-[#8c909c]">
            Visual expression analysis using pre-trained convolutional neural networks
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
            <Upload size={13} className="inline mr-1.5" /> Image Upload
          </button>
          <button
            className={`min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all sm:flex-none sm:px-3 sm:text-xs ${
              mode === 'webcam'
                ? 'bg-white text-black font-semibold'
                : 'text-[#8c909c] hover:text-white'
            }`}
            onClick={() => { setMode('webcam'); reset(); }}
          >
            <Video size={13} className="inline mr-1.5" /> Webcam Snapshot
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
            <Camera size={22} />
          </div>
          <p className="text-white font-semibold text-base mb-1">Click to select face image</p>
          <p className="text-[#717686] text-xs font-mono">JPG, PNG supported (front-facing face recommended)</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      )}

      {/* Webcam Mode */}
      {mode === 'webcam' && (
        <div className="mono-card space-y-4 p-4 sm:p-6">
          <div className="video-container max-w-lg mx-auto bg-black rounded-2xl overflow-hidden relative min-h-[280px] flex items-center justify-center border border-white/10">
            <video ref={webcam.setVideoRef} autoPlay muted playsInline className="w-full h-72 object-cover" />
            {webcam.isActive && (
              <>
                <FaceMeshOverlay
                  videoRef={webcam.videoRef}
                  faceRegion={result?.face_region}
                  faceDetected={result?.face_detected !== false}
                  emotion={result?.emotion}
                  confidence={result?.scores?.[result?.emotion]}
                  isActive={webcam.isActive}
                />
                <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs text-white z-20">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span>Live Feed</span>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            {!webcam.isActive ? (
              <button className="btn-white w-full justify-center px-6 py-2.5 text-xs sm:w-auto" onClick={webcam.start}>
                <Video size={14} className="text-black" />
                <span>Start Camera Feed</span>
              </button>
            ) : (
              <>
                <button className="btn-white w-full justify-center px-6 py-2.5 text-xs sm:w-auto" onClick={captureAndAnalyze} disabled={loading}>
                  <Camera size={14} className="text-black" /> Capture & Analyze
                </button>
                <button className="btn-danger w-full justify-center px-5 py-2.5 text-xs sm:w-auto" onClick={webcam.stop}>
                  Stop
                </button>
              </>
            )}
          </div>

          {webcam.error && (
            <p className="text-red-400 text-xs mt-2 text-center">{webcam.error}</p>
          )}
        </div>
      )}

      {/* Preview Thumbnail */}
      {preview && (
        <div className="mono-card flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <img src={preview} alt="Snapshot Preview" className="w-14 h-14 rounded-xl object-cover border border-white/10" />
            <div>
              <p className="text-xs font-semibold text-white">Analyzed Frame Snapshot</p>
              <p className="text-[10px] text-[#717686] font-mono">Sent to DeepFace Emotion Classifier</p>
            </div>
          </div>
          <button className="min-h-11 self-end text-xs text-[#8c909c] underline hover:text-white sm:self-auto" onClick={reset}>
            Clear
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && <LoadingSpinner text="Running DeepFace emotion analysis..." />}

      {/* Error */}
      {error && (
        <div className="mono-card p-4 border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fadeIn">
          {/* Main Emotion Card */}
          <div className="mono-card p-6 flex flex-col items-center justify-center text-center space-y-4">
            <span className="status-pill text-[10px]">Dominant Expression</span>
            <EmotionBadge
              emotion={result.emotion}
              confidence={result.scores?.[result.emotion]}
              size="lg"
            />
            <p className="text-[11px] text-[#717686] font-mono">
              DeepFace Local Checkpoint
            </p>
          </div>

          {/* Full Distribution Bars */}
          <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6 md:col-span-2">
            <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="text-sm font-semibold text-white">
                Facial Emotion Distribution
              </h3>
              <span className="text-[11px] text-[#717686] font-mono">Confidence %</span>
            </div>
            <EmotionChart data={result.scores} height={220} />
          </div>
        </div>
      )}
    </div>
  );
}
