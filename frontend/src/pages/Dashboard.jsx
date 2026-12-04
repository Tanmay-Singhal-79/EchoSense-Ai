import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Radio, Sparkles, AlertTriangle, Database, Cpu,
} from 'lucide-react';
import { getStatistics, getHealth } from '../services/api';
import AcousticSpectrum from '../components/AcousticSpectrum';
import ValenceDynamicsChart from '../components/ValenceDynamicsChart';
import EmotionDonutChart from '../components/EmotionDonutChart';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getStatistics(), getHealth()])
      .then(([statsData, healthData]) => {
        setStats(statsData);
        setHealth(healthData);
      })
      .catch((err) => console.error('Dashboard load error:', err))
      .finally(() => setLoading(false));
  }, []);

  const totalSessions = stats?.total_sessions ?? 0;
  const activeStreams = 12;
  const valence = '+0.64';
  const distressAlerts = 3;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* ─── Main Header Banner (Direct Ready-To-Use) ────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl md:text-3xl">
              Live Multi-Modal Analytics
            </h1>
            <span className="status-pill text-[10px] py-0.5 px-2 bg-white/[0.04]">
              Production Engine
            </span>
          </div>
          <p className="text-xs text-[#8c909c]">
            EchoSense AI • Speech and Facial Emotion Recognition Dashboard
          </p>
        </div>

        <div className="flex w-full flex-col items-start gap-3 sm:w-auto sm:flex-row sm:items-center">
          <span className="status-pill max-w-full whitespace-normal text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Real-Time Ingestion Active
          </span>
          <NavLink
            to="/live"
            className="btn-white w-full justify-center px-4 py-2 text-xs sm:w-auto"
          >
            <Radio size={13} className="text-black" />
            <span>Launch Live Ingestion</span>
          </NavLink>
        </div>
      </div>

      {/* ─── 4 Top Metric Cards (from Reference Image 2) ─────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="mono-card space-y-2 p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#8c909c]">
            <span className="text-xs font-medium">Active Audio/Video Streams</span>
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-white/80">
              <Radio size={14} />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tracking-tight">{activeStreams}</p>
          <p className="text-[11px] text-white/50 font-mono">+3 in last 10m</p>
        </div>

        {/* Metric 2 */}
        <div className="mono-card space-y-2 p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#8c909c]">
            <span className="text-xs font-medium">Avg. Emotion Valence</span>
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-white/80">
              <Sparkles size={14} />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tracking-tight">{valence}</p>
          <p className="text-[11px] text-emerald-400 font-mono">Positive State</p>
        </div>

        {/* Metric 3 */}
        <div className="mono-card space-y-2 p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#8c909c]">
            <span className="text-xs font-medium">High Distress Alerts</span>
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-white/80">
              <AlertTriangle size={14} />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tracking-tight">{distressAlerts}</p>
          <p className="text-[11px] text-[#8c909c] font-mono">Threshold &gt; 0.70</p>
        </div>

        {/* Metric 4 */}
        <div className="mono-card space-y-2 p-4 sm:p-5">
          <div className="flex items-center justify-between text-[#8c909c]">
            <span className="text-xs font-medium">Total Analyzed Sessions</span>
            <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-white/80">
              <Database size={14} />
            </div>
          </div>
          <p className="text-3xl font-bold text-white tracking-tight">{totalSessions}</p>
          <p className="text-[11px] text-[#8c909c] font-mono">All-Time Database</p>
        </div>
      </div>

      {/* ─── Middle Section: Feed + Donut Chart (from Reference Image 2) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Live Multimodal Feed + Acoustic Spectrum */}
        <div className="lg:col-span-7 space-y-6">
          {/* Live Multimodal Session Feed Card */}
          <div className="mono-card min-w-0 space-y-5 p-4 sm:p-6">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <span className="text-white/60 text-sm">📷</span>
                <h3 className="text-white font-semibold text-base tracking-tight">
                  Live Multimodal Session Feed
                </h3>
              </div>
              <span className="status-pill text-[10px]">
                Attention Fusion Active
              </span>
            </div>

            {/* Video Viewport Mockup / HUD container matching Screenshot 2 */}
            <div className="relative flex h-64 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#050608] p-2 sm:p-4">
              {/* Top Subject Tag */}
              <div className="flex items-center justify-center">
                <div className="bg-[#121317]/90 border border-white/20 px-4 py-1.5 rounded-xl backdrop-blur-md shadow-xl text-center">
                  <p className="text-xs font-bold text-white tracking-wide">
                    Subject #01: Calm
                  </p>
                </div>
              </div>

              {/* Center subtle scan outline */}
              <div className="mx-auto w-36 h-36 border border-white/25 rounded-2xl border-dashed flex items-center justify-center">
                <div className="w-16 h-16 rounded-full border border-white/15 flex items-center justify-center text-white/40 text-xs">
                  AI HUD
                </div>
              </div>

              {/* Bottom Metrics Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="metric-pill text-[10px]">Valence: +0.64</span>
                <span className="metric-pill text-[10px]">Arousal: 0.36</span>
                <span className="metric-pill text-[10px] text-white">Confidence: 81%</span>
              </div>
            </div>

            {/* Emotion Percentage Breakdown Bar */}
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 sm:gap-3">
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Happiness</span>
                <span className="text-xs font-mono font-bold text-white">68%</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Neutrality</span>
                <span className="text-xs font-mono font-bold text-white">22%</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Sadness</span>
                <span className="text-xs font-mono font-bold text-white">10%</span>
              </div>
            </div>
          </div>

          {/* Real-Time Speech Emotion Spectrum Equalizer (Screenshots 1 & 2) */}
          <AcousticSpectrum
            isActive={true}
            pitch="152.1 Hz"
            energy="0.48"
            wpm="145"
            audioEmotion="Calm"
          />
        </div>

        {/* Right Column (5 cols): Emotion Donut Distribution + Frustration Alerts */}
        <div className="lg:col-span-5 space-y-6">
          <EmotionDonutChart />

          {/* Engine Specification Access Card (from Reference Image 4) */}
          <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-white/5 flex items-center justify-center text-white/80">
                <Cpu size={14} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">
                  EchoSense AI Engine Access
                </h4>
                <p className="text-[11px] text-[#717686]">
                  Speech & facial emotion analytics pipeline
                </p>
              </div>
            </div>

            <div className="space-y-2 text-xs font-mono">
              <div className="flex flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[#8c909c]">Audio Model</span>
                <span className="break-words font-semibold text-white sm:text-right">LogMelCNN (8 Classes)</span>
              </div>
              <div className="flex flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[#8c909c]">Visual Model</span>
                <span className="break-words font-semibold text-white sm:text-right">DeepFace Vision (FER)</span>
              </div>
              <div className="flex flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[#8c909c]">Fusion Layer</span>
                <span className="break-words font-semibold text-white sm:text-right">Decision-Level Late Fusion</span>
              </div>
              <div className="flex flex-col items-start gap-1 rounded-xl border border-white/5 bg-white/[0.02] p-2.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-[#8c909c]">Target Latency</span>
                <span className="break-words font-semibold text-emerald-400 sm:text-right">&lt; 45ms per frame</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Bottom Wide Chart: Valence & Arousal Over Time (Screenshot 1 & 2) ── */}
      <ValenceDynamicsChart />
    </div>
  );
}
