import { getEmotionConfig } from '../utils/emotionConfig';

/**
 * High-tech Emotion Display Badge matching reference theme.
 */
export default function EmotionBadge({
  emotion,
  confidence,
  confidenceLabel = 'Confidence',
  size = 'md',
}) {
  const config = getEmotionConfig(emotion);

  const sizes = {
    sm: { emoji: 'text-2xl', label: 'text-sm', badge: 'text-[10px] px-2 py-0.5' },
    md: { emoji: 'text-4xl', label: 'text-lg', badge: 'text-xs px-2.5 py-0.5' },
    lg: { emoji: 'text-5xl', label: 'text-2xl', badge: 'text-sm px-3.5 py-1' },
  };

  const s = sizes[size] || sizes.md;

  return (
    <div className="flex flex-col items-center gap-1.5 animate-fadeIn">
      <span className={s.emoji}>{config.emoji}</span>
      <span className={`${s.label} font-bold text-white tracking-tight`}>
        {config.label}
      </span>
      {confidence !== undefined && (
        <span className={`${s.badge} status-pill font-mono`}>
          {confidenceLabel}: {confidence.toFixed(1)}%
        </span>
      )}
    </div>
  );
}
