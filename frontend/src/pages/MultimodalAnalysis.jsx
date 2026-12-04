import { useState, useRef } from 'react';
import {
  Mic, Camera, Layers, Play, RotateCcw, Settings2, Sliders,
} from 'lucide-react';
import { predictMultimodal } from '../services/api';
import { useWebcam } from '../hooks/useWebcam';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import EmotionBadge from '../components/EmotionBadge';
import EmotionChart from '../components/EmotionChart';
import FaceMeshOverlay from '../components/FaceMeshOverlay';
import LoadingSpinner from '../components/LoadingSpinner';

export default function MultimodalAnalysis() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fusionMethod, setFusionMethod] = useState('average');
  const [audioWeight, setAudioWeight] = useState(0.5);
  const [faceWeight, setFaceWeight] = useState(0.5);
  const [audioFile, setAudioFile] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [showConfig, setShowConfig] = useState(false);
  const audioInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const webcam = useWebcam();
  const recorder = useAudioRecorder();

  const handleAnalyze = async () => {
    let audioData = audioFile || recorder.audioBlob;
    let imageData = imageFile;

    if (!imageData && webcam.isActive) {
      imageData = await webcam.captureFrame();
    }

    if (!audioData) {
      setError('Please provide audio (upload a file or record speech).');
      return;
    }
    if (!imageData) {
      setError('Please provide an image (upload a file or take a webcam snapshot).');
      return;
    }

    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const data = await predictMultimodal(
        audioData, imageData, fusionMethod, audioWeight, faceWeight
      );
      setResult(data);
    } catch (err) {
      const detail = err.response?.data?.detail || err.message;
      setError(`Multimodal analysis failed: ${detail}`);
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setResult(null);
    setError(null);
    setAudioFile(null);
    setImageFile(null);
    if (audioInputRef.current) audioInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl md:text-3xl">
              Multimodal Fusion Perception
            </h1>
            <span className="status-pill text-[10px] py-0.5 px-2 bg-white/[0.04]">
              Decision-Level Fusion
            </span>
          </div>
          <p className="text-xs text-[#8c909c]">
            Combine synchronized acoustic features and visual facial expressions
          </p>
        </div>

        <button
          className={`btn-outline w-full justify-center px-4 py-2 text-xs sm:w-auto ${showConfig ? 'bg-white/10 text-white' : ''}`}
          onClick={() => setShowConfig(!showConfig)}
        >
          <Sliders size={13} />
          <span>{showConfig ? 'Hide Fusion Settings' : 'Fusion Weights & Strategy'}</span>
        </button>
      </div>

      {/* Fusion Configuration Card */}
      {showConfig && (
        <div className="mono-card space-y-4 border-white/20 p-4 animate-fadeIn sm:p-6">
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
              Multimodal Strategy Parameters
            </h3>
            <span className="status-pill text-[10px]">Heuristic Late Fusion</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-[#8c909c] block mb-1.5 font-mono">
                Fusion Heuristic
              </label>
              <select
                value={fusionMethod}
                onChange={(e) => setFusionMethod(e.target.value)}
                className="w-full bg-[#131418] border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none focus:border-white/30"
              >
                <option value="average">Score Averaging (50/50)</option>
                <option value="weighted">Weighted Acoustic / Visual</option>
                <option value="max_confidence">Max Confidence Modality</option>
                <option value="audio_only">Acoustic Prior Only</option>
                <option value="face_only">Visual Prior Only</option>
              </select>
            </div>

            {fusionMethod === 'weighted' && (
              <>
                <div>
                  <label className="text-xs text-[#8c909c] block mb-1.5 font-mono">
                    Audio Weight: {audioWeight.toFixed(2)}
                  </label>
                  <input
                    type="range" min="0" max="1" step="0.05"
                    value={audioWeight}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setAudioWeight(v);
                      setFaceWeight(parseFloat((1 - v).toFixed(2)));
                    }}
                    className="w-full accent-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-[#8c909c] block mb-1.5 font-mono">
                    Face Weight: {faceWeight.toFixed(2)}
                  </label>
                  <input
                    type="range" min="0" max="1" step="0.05"
                    value={faceWeight}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setFaceWeight(v);
                      setAudioWeight(parseFloat((1 - v).toFixed(2)));
                    }}
                    className="w-full accent-white"
                  />
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Input Section (2 Columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Audio Input Box */}
        <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-white font-semibold text-sm">
              <Mic size={15} className="text-white/80" /> Acoustic Modality Input
            </h3>
            <span className="text-[10px] text-[#717686] font-mono">LogMelCNN</span>
          </div>

          {!audioFile ? (
            <div
              className="cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center transition-all hover:border-white/30 sm:p-8"
              onClick={() => audioInputRef.current?.click()}
            >
              <Mic size={20} className="mx-auto mb-2 text-white/60" />
              <p className="text-xs font-semibold text-white">Upload audio file (WAV/MP3)</p>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              />
            </div>
          ) : (
            <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="min-w-0 truncate font-mono text-xs text-white">{audioFile.name}</span>
              </div>
              <button className="min-h-11 shrink-0 px-2 text-xs text-[#8c909c] underline hover:text-white" onClick={() => setAudioFile(null)}>
                Clear
              </button>
            </div>
          )}

          {/* Or Record Micro Audio */}
          <div className="text-center pt-1 border-t border-white/5">
            <p className="text-[#717686] text-[11px] mb-2 font-mono">— or record live voice —</p>
            {!recorder.isRecording && !recorder.audioBlob && (
              <button className="btn-outline text-xs px-4 py-2" onClick={recorder.start}>
                <Mic size={13} /> Record Speech
              </button>
            )}
            {recorder.isRecording && (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                <span className="text-xs font-mono text-white">Recording ({recorder.duration}s)</span>
                <button className="btn-danger text-[11px] py-1 px-3" onClick={recorder.stop}>Stop</button>
              </div>
            )}
            {recorder.audioBlob && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-white/[0.03] p-2">
                <span className="text-xs font-mono text-emerald-400">✓ Recorded ({recorder.duration}s)</span>
                <button className="min-h-11 px-2 text-xs text-[#8c909c] underline hover:text-white" onClick={() => recorder.start()}>Retake</button>
              </div>
            )}
          </div>
        </div>

        {/* Visual Input Box */}
        <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-white font-semibold text-sm">
              <Camera size={15} className="text-white/80" /> Visual Modality Input
            </h3>
            <span className="text-[10px] text-[#717686] font-mono">DeepFace</span>
          </div>

          {!imageFile ? (
            <div
              className="cursor-pointer rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-5 text-center transition-all hover:border-white/30 sm:p-8"
              onClick={() => imageInputRef.current?.click()}
            >
              <Camera size={20} className="mx-auto mb-2 text-white/60" />
              <p className="text-xs font-semibold text-white">Upload face image (JPG/PNG)</p>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              />
            </div>
          ) : (
            <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <img src={URL.createObjectURL(imageFile)} alt="Selected face" className="w-9 h-9 rounded-lg object-cover border border-white/10" />
                <span className="min-w-0 truncate font-mono text-xs text-white">{imageFile.name || 'Webcam Snapshot'}</span>
              </div>
              <button className="min-h-11 shrink-0 px-2 text-xs text-[#8c909c] underline hover:text-white" onClick={() => setImageFile(null)}>
                Clear
              </button>
            </div>
          )}

          {/* Or Webcam Snapshot */}
          <div className="text-center pt-1 border-t border-white/5">
            <p className="text-[#717686] text-[11px] mb-2 font-mono">— or capture webcam frame —</p>
            {!webcam.isActive && !imageFile && (
              <button className="btn-outline text-xs px-4 py-2" onClick={webcam.start}>
                <Camera size={13} /> Start Camera
              </button>
            )}

            {webcam.isActive && (
              <div className="space-y-3">
                <div className="video-container max-w-xs mx-auto rounded-xl overflow-hidden bg-black relative border border-white/10">
                  <video ref={webcam.setVideoRef} autoPlay muted playsInline className="w-full h-44 object-cover" />
                  <FaceMeshOverlay
                    videoRef={webcam.videoRef}
                    faceRegion={null}
                    faceDetected={true}
                    emotion="neutral"
                    confidence={85}
                    isActive={webcam.isActive}
                  />
                </div>
                <div className="flex flex-col justify-center gap-2 sm:flex-row">
                  <button
                    className="btn-white w-full justify-center px-4 py-1.5 text-xs sm:w-auto"
                    onClick={async () => {
                      const blob = await webcam.captureFrame();
                      if (blob) {
                        setImageFile(blob);
                        webcam.stop();
                      }
                    }}
                  >
                    Take Snapshot
                  </button>
                  <button className="btn-danger w-full justify-center px-3 py-1.5 text-xs sm:w-auto" onClick={webcam.stop}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="text-center pt-2">
        <button
        className="btn-white w-full justify-center px-8 py-3.5 text-xs shadow-lg shadow-white/10 sm:w-auto"
          onClick={handleAnalyze}
          disabled={loading}
        >
          <Layers size={15} className="text-black" />
          <span>Execute Multimodal Fusion</span>
        </button>
      </div>

      {/* Loading */}
      {loading && <LoadingSpinner text="Computing decision fusion across acoustic and visual matrices..." />}

      {/* Error */}
      {error && (
        <div className="mono-card p-4 border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {/* Results (3 Columns) */}
      {result && (
        <div className="space-y-6 animate-fadeIn">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Audio Prediction */}
            <div className="mono-card p-6 text-center space-y-3">
              <span className="text-[10px] text-[#717686] font-mono uppercase tracking-wider">Acoustic (LogMelCNN)</span>
              <EmotionBadge emotion={result.audio?.emotion} confidence={result.audio?.confidence} />
            </div>

            {/* Fused Consensus */}
            <div className="mono-card p-6 text-center space-y-3 border-white/25 bg-gradient-to-b from-[#14151b] to-[#0c0d12]">
              <span className="status-pill text-[10px]">Multimodal Fused Consensus</span>
              <EmotionBadge emotion={result.fusion?.emotion} confidence={result.fusion?.scores?.[result.fusion?.emotion]} size="lg" />
              <p className="text-[10px] text-[#717686] font-mono">{result.fusion?.method}</p>
            </div>

            {/* Visual Prediction */}
            <div className="mono-card p-6 text-center space-y-3">
              <span className="text-[10px] text-[#717686] font-mono uppercase tracking-wider">Visual (DeepFace)</span>
              <EmotionBadge emotion={result.face?.emotion} confidence={result.face?.scores?.[result.face?.emotion]} />
            </div>
          </div>

          {/* Fused Probability Chart */}
          {result.fusion?.scores && (
            <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6">
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Fused Emotion Probability Distribution
                </h3>
                <span className="text-[11px] text-[#717686] font-mono">Consensus Weights</span>
              </div>
              <EmotionChart data={result.fusion.scores} height={220} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
