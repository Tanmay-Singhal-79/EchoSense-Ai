import axios from 'axios';
import { auth } from '../firebase';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

api.interceptors.request.use(async (config) => {
  const user = auth?.currentUser;
  if (user) {
    config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
  }
  return config;
});

// ─── Health ─────────────────────────────────────────────────────────────
export const getHealth = () => api.get('/health').then(r => r.data);

// ─── Audio Prediction ───────────────────────────────────────────────────
export const predictAudio = (file) => {
  const fd = new FormData();
  fd.append('file', file, file.name || 'recording.wav');
  return api.post('/predict/audio', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data);
};

// ─── Face Prediction ────────────────────────────────────────────────────
export const predictFace = (file) => {
  const fd = new FormData();
  fd.append('file', file, file.name || 'snapshot.jpg');
  return api.post('/predict/face', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data);
};

// ─── Multimodal Prediction ──────────────────────────────────────────────
export const predictMultimodal = (audioFile, imageFile, method = 'average', audioWeight = 0.5, faceWeight = 0.5) => {
  const fd = new FormData();
  fd.append('audio', audioFile, audioFile.name || 'audio.wav');
  fd.append('image', imageFile, imageFile.name || 'image.jpg');
  fd.append('fusion_method', method);
  fd.append('audio_weight', audioWeight.toString());
  fd.append('face_weight', faceWeight.toString());
  return api.post('/predict/multimodal', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(r => r.data);
};

// ─── History ────────────────────────────────────────────────────────────
export const getHistory = (params = {}) =>
  api.get('/history', { params }).then(r => r.data);

// ─── Statistics ─────────────────────────────────────────────────────────
export const getStatistics = () => api.get('/statistics').then(r => r.data);

// ─── WebSocket URL ──────────────────────────────────────────────────────
export const getWsUrl = () => {
  const wsBase = import.meta.env.VITE_WS_URL;
  if (wsBase) return `${wsBase}/ws/live`;
  const loc = window.location;
  const proto = loc.protocol === 'https:' ? 'wss:' : 'ws:';
  const apiBase = import.meta.env.VITE_API_URL || '/api';
  if (/^https?:\/\//.test(apiBase)) {
    return `${apiBase.replace(/^http/, 'ws').replace(/\/$/, '')}/ws/live`;
  }
  return `${proto}//${loc.host}${apiBase.replace(/\/$/, '')}/ws/live`;
};
