/**
 * Emotion display utilities — colors, emojis, labels.
 */

export const EMOTION_CONFIG = {
  Neutral:   { color: '#9ca0bf', bg: 'rgba(156,160,191,0.15)', emoji: '😐', label: 'Neutral' },
  Calm:      { color: '#00d4ff', bg: 'rgba(0,212,255,0.15)',   emoji: '😌', label: 'Calm' },
  Happy:     { color: '#ffb84d', bg: 'rgba(255,184,77,0.15)',  emoji: '😊', label: 'Happy' },
  Sad:       { color: '#6c63ff', bg: 'rgba(108,99,255,0.15)',  emoji: '😢', label: 'Sad' },
  Angry:     { color: '#ff5c72', bg: 'rgba(255,92,114,0.15)',  emoji: '😠', label: 'Angry' },
  Fearful:   { color: '#a855f7', bg: 'rgba(168,85,247,0.15)', emoji: '😨', label: 'Fearful' },
  Disgust:   { color: '#22c55e', bg: 'rgba(34,197,94,0.15)',  emoji: '🤢', label: 'Disgust' },
  Surprised: { color: '#ff4da6', bg: 'rgba(255,77,166,0.15)', emoji: '😲', label: 'Surprised' },
  // DeepFace lowercase aliases
  neutral:   { color: '#9ca0bf', bg: 'rgba(156,160,191,0.15)', emoji: '😐', label: 'Neutral' },
  happy:     { color: '#ffb84d', bg: 'rgba(255,184,77,0.15)',  emoji: '😊', label: 'Happy' },
  sad:       { color: '#6c63ff', bg: 'rgba(108,99,255,0.15)',  emoji: '😢', label: 'Sad' },
  angry:     { color: '#ff5c72', bg: 'rgba(255,92,114,0.15)',  emoji: '😠', label: 'Angry' },
  fear:      { color: '#a855f7', bg: 'rgba(168,85,247,0.15)', emoji: '😨', label: 'Fearful' },
  disgust:   { color: '#22c55e', bg: 'rgba(34,197,94,0.15)',  emoji: '🤢', label: 'Disgust' },
  surprise:  { color: '#ff4da6', bg: 'rgba(255,77,166,0.15)', emoji: '😲', label: 'Surprised' },
  unknown:   { color: '#666', bg: 'rgba(102,102,102,0.15)',   emoji: '❓', label: 'Unknown' },
};

export const getEmotionConfig = (emotion) =>
  EMOTION_CONFIG[emotion] || EMOTION_CONFIG.unknown;

export const CHART_COLORS = [
  '#6c63ff', '#00d4ff', '#ff4da6', '#ffb84d',
  '#00e5a0', '#ff5c72', '#a855f7', '#22c55e',
];
