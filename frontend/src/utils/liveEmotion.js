const FACE_SCORE_KEYS = [
  'angry',
  'disgust',
  'fear',
  'happy',
  'sad',
  'surprise',
  'neutral',
];

const FACE_TO_AUDIO_MAP = {
  neutral: 'Neutral',
  happy: 'Happy',
  sad: 'Sad',
  angry: 'Angry',
  fear: 'Fearful',
  disgust: 'Disgust',
  surprise: 'Surprised',
};

const AUDIO_LABELS = [
  'Neutral',
  'Calm',
  'Happy',
  'Sad',
  'Angry',
  'Fearful',
  'Disgust',
  'Surprised',
];

export function smoothFaceResult(previous, incoming) {
  if (!incoming?.face_detected) {
    return {
      ...incoming,
      emotion: 'unknown',
      scores: Object.fromEntries(FACE_SCORE_KEYS.map((label) => [label, 0])),
    };
  }

  if (!previous?.face_detected) return incoming;

  const scores = Object.fromEntries(
    FACE_SCORE_KEYS.map((label) => [
      label,
      (Number(previous.scores?.[label]) || 0) * 0.65
        + (Number(incoming.scores?.[label]) || 0) * 0.35,
    ]),
  );
  const emotion = FACE_SCORE_KEYS.reduce(
    (top, label) => (scores[label] > scores[top] ? label : top),
    FACE_SCORE_KEYS[0],
  );

  return { ...incoming, emotion, scores };
}

export function calculateLiveFusion(faceResult, audioResult) {
  if (
    !faceResult?.face_detected
    || !faceResult.scores
    || !audioResult?.speech_detected
    || !audioResult.probabilities
  ) return null;

  const fused = {};
  for (const label of AUDIO_LABELS) {
    const audioScore = audioResult.probabilities[label] || 0;
    const faceKey = Object.keys(FACE_TO_AUDIO_MAP).find(
      (key) => FACE_TO_AUDIO_MAP[key] === label,
    );
    const faceScore = faceKey ? faceResult.scores[faceKey] || 0 : 0;
    fused[label] = audioScore * 0.5 + faceScore * 0.5;
  }

  const total = Object.values(fused).reduce((sum, score) => sum + score, 0);
  if (total <= 0) return null;
  for (const label of AUDIO_LABELS) {
    fused[label] = Math.round((fused[label] * 100) / total);
  }

  const emotion = AUDIO_LABELS.reduce(
    (top, label) => (fused[label] > fused[top] ? label : top),
    AUDIO_LABELS[0],
  );
  return {
    emotion,
    confidence: fused[emotion],
    scores: fused,
    method: 'Unvalidated 50/50 score average',
  };
}
