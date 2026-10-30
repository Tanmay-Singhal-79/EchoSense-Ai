import { NavLink } from 'react-router-dom';
import {
  Sparkles, ShieldCheck, Zap, Lock, Cpu,
  Layers, ArrowRight, Radio, ExternalLink,
} from 'lucide-react';
import AcousticSpectrum from '../components/AcousticSpectrum';

export default function About() {
  return (
    <div className="space-y-12 max-w-5xl mx-auto py-4 animate-fadeIn">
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
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            EchoSense AI
          </h1>
        </div>

        <h2 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tighter leading-none">
          Understand the human signal.
        </h2>

        <p className="text-base sm:text-lg text-[#8c909c] leading-relaxed max-w-2xl mx-auto">
          EchoSense AI unifies deep speech acoustic features (pitch, tone, speech velocity)
          with high-frequency visual facial emotion indicators through attention-based
          multi-modal fusion. Real-time sentiment intelligence engineered for high-consequence interactions.
        </p>

        <div className="pt-2 flex justify-center gap-3">
          <NavLink to="/live" className="btn-white text-xs px-6 py-3">
            <Radio size={14} className="text-black" />
            <span>Launch Live Multi-Modal Feed</span>
          </NavLink>
          <NavLink to="/" className="btn-outline text-xs px-6 py-3">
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
      <div className="mono-card p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/90">
              <Cpu size={16} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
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
            <span className="text-white font-semibold">Custom LogMelCNN (3 Conv2D Blocks + AdaptiveAvgPool)</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Audio Preprocessing</span>
            <span className="text-white font-semibold">16 kHz Mono • 64 Mel Bins • n_fft 1024 • hop 256 • Z-score Norm</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Visual Model Architecture</span>
            <span className="text-white font-semibold">DeepFace Facial Emotion Recognition (FER)</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Local Model Checkpoints</span>
            <span className="text-emerald-400 font-semibold">logmel_cnn_v2_best.pth & facial_expression_model_weights.h5</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Fusion Layer</span>
            <span className="text-white font-semibold">Attention-Based Decision Late Fusion (Configurable Weights)</span>
          </div>
          <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-[#8c909c]">Target Latency</span>
            <span className="text-emerald-400 font-semibold">&lt; 45ms per frame (Sub-50ms WebSocket Stream)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
