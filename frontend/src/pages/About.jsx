import { NavLink } from 'react-router-dom';
import {
  Sparkles, ShieldCheck, Zap, Lock, Cpu,
  Layers, ArrowRight, Radio, ExternalLink,
} from 'lucide-react';
import AcousticSpectrum from '../components/AcousticSpectrum';

export default function About() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 py-2 animate-fadeIn sm:space-y-12 sm:py-4">
      {/* ─── Hero Section (matching Reference Image 3) ────────────────── */}
      <div className="text-center space-y-5 max-w-3xl mx-auto pt-4">
        <div className="inline-flex items-center gap-2 status-pill py-1 px-3.5 bg-white/[0.04]">
          <Sparkles size={12} className="text-white" />
          <span>Next-Gen Multi-Modal Perception</span>
        </div>

        <div className="flex items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center text-white">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a4 4 0 0 0-4 4v12a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4Z" />
              <path d="M16 10a6 6 0 0 1 6 6v2" />
              <path d="M8 10a6 6 0 0 0-6 6v2" />
            </svg>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            EchoSense AI
          </h1>
        </div>

        <h2 className="text-3xl font-extrabold leading-tight tracking-tighter text-white sm:text-6xl">
          Understand the human signal.
        </h2>

        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#8c909c] sm:text-lg">
          EchoSense AI unifies deep speech acoustic features (pitch, tone, speech velocity)
          with high-frequency visual facial emotion indicators through attention-based
          multi-modal fusion. Real-time sentiment intelligence engineered for high-consequence interactions.
        </p>

        <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
          <NavLink to="/live" className="btn-white w-full justify-center px-6 py-3 text-xs sm:w-auto">
            <Radio size={14} className="text-black" />
            <span>Launch Live Multi-Modal Feed</span>
          </NavLink>
          <NavLink to="/" className="btn-outline w-full justify-center px-6 py-3 text-xs sm:w-auto">
            <span>Explore Analytics Dashboard</span>
          </NavLink>
        </div>
      </div>

      {/* ─── Real-Time Speech Spectrum (matching Reference Image 3) ─────── */}
      <div className="max-w-4xl mx-auto">
        <AcousticSpectrum
          isActive={true}
          pitch="152.1 Hz"
          energy="0.48"
          wpm="145"
          audioEmotion="Neutral"
        />
      </div>

      {/* ─── 3 Column Feature Cards (matching Reference Image 3) ────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 sm:gap-5">
        {/* Card 1 */}
        <div className="mono-card p-6 space-y-3">
          <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/90">
            <ShieldCheck size={16} />
          </div>
          <h3 className="text-base font-semibold text-white tracking-tight">
            Responsible AI
          </h3>
          <p className="text-xs text-[#8c909c] leading-relaxed">
            Bias-audited multi-modal weights with transparent confidence calibrated thresholds.
          </p>
        </div>

        {/* Card 2 */}
        <div className="mono-card p-6 space-y-3">
          <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/90">
            <Zap size={16} />
          </div>
          <h3 className="text-base font-semibold text-white tracking-tight">
            Real-time insights
          </h3>
          <p className="text-xs text-[#8c909c] leading-relaxed">
            Sub-50ms inference latency across parallel acoustic spectrogram and facial perception pipelines.
          </p>
        </div>

        {/* Card 3 */}
        <div className="mono-card p-6 space-y-3">
          <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/90">
            <Lock size={16} />
          </div>
          <h3 className="text-base font-semibold text-white tracking-tight">
            Privacy-first
          </h3>
          <p className="text-xs text-[#8c909c] leading-relaxed">
            Zero raw media storage. Real-time frames and audio chunks process ephemerally in RAM.
          </p>
        </div>
      </div>

      {/* ─── Technical Specifications Table (matching Reference Image 4) ─ */}
      <div className="mono-card min-w-0 space-y-5 p-4 sm:space-y-6 sm:p-8">
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/90">
              <Cpu size={16} />
            </div>
            <div className="min-w-0">
              <h3 className="break-words text-base font-bold tracking-tight text-white sm:text-lg">
                EchoSense AI Pipeline Architecture
              </h3>
              <p className="text-xs text-[#717686]">
                Production Model Checkpoints & Preprocessing Specifications
              </p>
            </div>
          </div>
          <span className="status-pill text-xs">v1.0 Production Core</span>
        </div>

        <div className="divide-y divide-white/[0.06] text-xs font-mono">
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Audio Model Architecture</span>
            <span className="break-words font-semibold text-white sm:text-right">Custom LogMelCNN (3 Conv2D Blocks + AdaptiveAvgPool)</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Audio Preprocessing</span>
            <span className="break-words font-semibold text-white sm:text-right">16 kHz Mono • 64 Mel Bins • n_fft 1024 • hop 256 • Z-score Norm</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Visual Model Architecture</span>
            <span className="break-words font-semibold text-white sm:text-right">DeepFace Facial Emotion Recognition (FER)</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Local Model Checkpoints</span>
            <span className="break-words font-semibold text-emerald-400 sm:text-right">logmel_cnn_v2_best.pth & facial_expression_model_weights.h5</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Fusion Layer</span>
            <span className="break-words font-semibold text-white sm:text-right">Attention-Based Decision Late Fusion (Configurable Weights)</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Target Latency</span>
            <span className="break-words font-semibold text-emerald-400 sm:text-right">&lt; 45ms per frame (Sub-50ms WebSocket Stream)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
