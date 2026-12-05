import { useEffect, useState } from 'react';
import { Activity, Radio, Volume2 } from 'lucide-react';

export function AcousticSpectrum({
  isActive = true,
  pitch,
  energy,
  wpm,
  audioEmotion = null,
  showSpectrum = true,
}) {
  const [barHeights, setBarHeights] = useState(Array(32).fill(25));

  useEffect(() => {
    if (!isActive || !showSpectrum) return;

    const interval = setInterval(() => {
      setBarHeights((prev) =>
        prev.map(() => {
          // Subtle organic audio fluctuation
          const base = Math.random() * 65 + 15;
          return Math.floor(base);
        })
      );
    }, 180);

    return () => clearInterval(interval);
  }, [isActive, showSpectrum]);

  return (
    <div className="mono-card min-w-0 space-y-4 p-4 sm:p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span className="text-white font-medium text-sm tracking-tight">
            Acoustic Emotion Stream
          </span>
          {audioEmotion && (
            <span className="metric-pill text-white/90">
              Detected: {audioEmotion}
            </span>
          )}
        </div>

        {/* Micro Metric Pills */}
        {(pitch || energy || wpm) && (
          <div className="flex flex-wrap items-center gap-2">
            {pitch && (
              <span className="metric-pill">
                <Radio size={12} className="text-white/70" /> {pitch} Pitch
              </span>
            )}
            {energy && (
              <span className="metric-pill">
                <Activity size={12} className="text-white/70" /> {energy} Energy
              </span>
            )}
            {wpm && (
              <span className="metric-pill">
                <Volume2 size={12} className="text-white/70" /> {wpm} wpm
              </span>
            )}
          </div>
        )}
      </div>

      {/* Silver Equalizer Spectrum Bars */}
      {showSpectrum ? (
        <div className="h-14 flex items-end justify-between gap-1.5 px-2 py-1 bg-black/40 rounded-xl border border-white/5">
          {barHeights.map((h, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm transition-all duration-200 ease-out"
              style={{
                height: `${isActive ? h : 12}%`,
                background: 'linear-gradient(180deg, #ffffff 0%, rgba(255,255,255,0.7) 40%, rgba(255,255,255,0.15) 100%)',
                boxShadow: isActive && h > 60 ? '0 0 10px rgba(255, 255, 255, 0.4)' : 'none',
              }}
            />
          ))}
        </div>
      ) : (
        <p className="text-center text-xs text-[#717686]">
          Audio is analyzed in short samples; no live pitch or speech-rate measurement is shown.
        </p>
      )}

      {/* Footer labels */}
      <div className="flex flex-col gap-1 font-mono text-[10px] text-[#717686] sm:flex-row sm:items-center sm:justify-between sm:text-[11px]">
        <span>Audio model sample status</span>
        <span>Experimental estimate</span>
      </div>
    </div>
  );
}

export default AcousticSpectrum;
