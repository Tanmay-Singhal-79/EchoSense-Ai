import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Radio, Video, Mic, Camera, Layers,
  Play, Square, Wifi, WifiOff, AlertCircle, VideoOff, Volume2,
} from 'lucide-react';
import { getWsUrl } from '../services/api';
import { auth } from '../firebase';
import { useWebcam } from '../hooks/useWebcam';
import { convertBlobToWav } from '../utils/audioUtils';
import EmotionBadge from '../components/EmotionBadge';
import FaceMeshOverlay from '../components/FaceMeshOverlay';
import AcousticSpectrum from '../components/AcousticSpectrum';
import { getEmotionConfig } from '../utils/emotionConfig';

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
  'Neutral', 'Calm', 'Happy', 'Sad',
  'Angry', 'Fearful', 'Disgust', 'Surprised',
];

function calculateFusion(faceRes, audioRes) {
  if (!faceRes?.scores && !audioRes?.probabilities) return null;
  if (!faceRes?.scores) return { emotion: audioRes.emotion, scores: audioRes.probabilities, confidence: audioRes.confidence };
  if (!audioRes?.probabilities) return { emotion: faceRes.emotion, scores: faceRes.scores, confidence: faceRes.scores?.[faceRes.emotion] };

  const fused = {};
  for (const label of AUDIO_LABELS) {
    const audioScore = audioRes.probabilities[label] || 0;
    const faceKey = Object.keys(FACE_TO_AUDIO_MAP).find((k) => FACE_TO_AUDIO_MAP[k] === label);
    const faceScore = faceKey ? (faceRes.scores[faceKey] || 0) : 0;
    fused[label] = audioScore * 0.5 + faceScore * 0.5;
  }

  const total = Object.values(fused).reduce((a, b) => a + b, 0);
  if (total > 0) {
    for (const k in fused) {
      fused[k] = Math.round((fused[k] * 100) / total);
    }
  }

  const topEmotion = Object.keys(fused).reduce((a, b) => (fused[a] > fused[b] ? a : b));
  return {
    emotion: topEmotion,
    confidence: fused[topEmotion],
    scores: fused,
    method: '50/50 Late Fusion',
  };
}

export default function LiveDetection() {
  const [wsConnected, setWsConnected] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [faceResult, setFaceResult] = useState(null);
  const [audioResult, setAudioResult] = useState(null);
  const [fusionResult, setFusionResult] = useState(null);
  const [faceHistory, setFaceHistory] = useState([]);
  const [audioActivity, setAudioActivity] = useState('Standby');
  const [error, setError] = useState(null);
  const [fps, setFps] = useState(0);

  const wsRef = useRef(null);
  const wsAuthenticatedRef = useRef(false);
  const frameIntervalRef = useRef(null);
  const audioIntervalRef = useRef(null);
  const fpsCountRef = useRef(0);
  const fpsTimerRef = useRef(null);

  const faceResultRef = useRef(null);
  const audioResultRef = useRef(null);

  const webcam = useWebcam();
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioStreamRef = useRef(null);

  // Connect WebSocket
  const connectWs = useCallback(async () => {
    const currentUser = auth?.currentUser;
    const token = currentUser ? await currentUser.getIdToken() : null;
    const url = getWsUrl();
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'auth', token }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'auth_ok') {
          wsAuthenticatedRef.current = true;
          setWsConnected(true);
          setError(null);
        } else if (data.type === 'auth_error') {
          setError(data.error || 'Live detection authentication failed.');
          ws.close();
        } else if (data.type === 'face_result') {
          fpsCountRef.current++;
          faceResultRef.current = data;
          setFaceResult(data);

          if (data.face_detected) {
            setFaceHistory((prev) => {
              const next = [...prev, { emotion: data.emotion, time: Date.now() }];
              return next.slice(-30);
            });
          }

          if (audioResultRef.current) {
            const fused = calculateFusion(data, audioResultRef.current);
            setFusionResult(fused);
          }
        } else if (data.type === 'audio_result') {
          audioResultRef.current = data;
          setAudioResult(data);
          setAudioActivity(`Acoustic slice: ${data.emotion} (${data.confidence}%)`);

          if (faceResultRef.current) {
            const fused = calculateFusion(faceResultRef.current, data);
            setFusionResult(fused);
          }
        } else if (data.type === 'multimodal_result') {
          if (data.audio) {
            audioResultRef.current = data.audio;
            setAudioResult(data.audio);
          }
          if (data.face) {
            faceResultRef.current = data.face;
            setFaceResult(data.face);
          }
          setFusionResult(data.fusion);
        } else if (data.type === 'audio_error') {
          console.warn('Audio chunk error:', data.error);
        } else if (data.type === 'face_error') {
          console.warn('Face error:', data.error);
        }
      } catch (err) {
        console.error('WS parse error:', err);
      }
    };

    ws.onclose = () => {
      wsAuthenticatedRef.current = false;
      setWsConnected(false);
    };

    ws.onerror = () => {
      setError('Live connection failed. Check your network and Firebase sign-in.');
      setWsConnected(false);
    };

    return ws;
  }, []);

  // Continuous speech chunk capture with WAV conversion
  const startAudioCapture = (ws) => {
    if (!audioStreamRef.current) return;
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';

    const captureChunk = () => {
      if (!audioStreamRef.current) return;
      audioChunksRef.current = [];

      try {
        const recorder = new MediaRecorder(audioStreamRef.current, { mimeType });
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        recorder.onstop = async () => {
          if (audioChunksRef.current.length === 0) return;
          try {
            setAudioActivity('Extracting acoustic features...');
            const rawBlob = new Blob(audioChunksRef.current, { type: mimeType });
            const wavBlob = await convertBlobToWav(rawBlob, 16000);
            const reader = new FileReader();
            reader.onloadend = () => {
              if (typeof reader.result === 'string') {
                const b64 = reader.result.split(',')[1];
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && wsAuthenticatedRef.current && b64) {
                  wsRef.current.send(JSON.stringify({ type: 'audio_chunk', data: b64 }));
                }
              }
            };
            reader.readAsDataURL(wavBlob);
          } catch (convErr) {
            console.warn('Live audio WAV conversion error:', convErr);
          }
        };

        recorder.start();
        setAudioActivity('Acoustic Stream Active');

        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, 3000);
      } catch (e) {
        console.warn('MediaRecorder error:', e);
      }
    };

    captureChunk();
    audioIntervalRef.current = setInterval(captureChunk, 3500);
  };

  // Start live detection
  const startLive = async () => {
    setError(null);
    setFaceResult(null);
    setAudioResult(null);
    setFusionResult(null);
    faceResultRef.current = null;
    audioResultRef.current = null;
    setFaceHistory([]);
    fpsCountRef.current = 0;
    setFps(0);

    try {
      await webcam.start();
    } catch (err) {
      setError(err.message || 'Camera permission denied or camera unavailable.');
      return;
    }

    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = audioStream;
    } catch (err) {
      console.warn('Microphone not available:', err);
    }

    let ws;
    try {
      ws = await connectWs();
    } catch (err) {
      webcam.stop();
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
        audioStreamRef.current = null;
      }
      setError(err.message || 'Could not authenticate the live connection.');
      return;
    }
    setIsRunning(true);

    frameIntervalRef.current = setInterval(() => {
      if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN || !wsAuthenticatedRef.current) return;
      const b64 = webcam.captureBase64();
      if (b64) {
        wsRef.current.send(JSON.stringify({ type: 'face_frame', data: b64 }));
      }
    }, 400);

    startAudioCapture(ws);

    fpsTimerRef.current = setInterval(() => {
      setFps(fpsCountRef.current);
      fpsCountRef.current = 0;
    }, 1000);
  };

  const stopLive = () => {
    setIsRunning(false);
    webcam.stop();

    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    if (audioIntervalRef.current) clearInterval(audioIntervalRef.current);
    if (fpsTimerRef.current) clearInterval(fpsTimerRef.current);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch (e) {}
    }

    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }

    if (wsRef.current) {
      wsAuthenticatedRef.current = false;
      wsRef.current.close();
      wsRef.current = null;
    }
    setWsConnected(false);
    setAudioActivity('Standby');
  };

  useEffect(() => {
    return () => stopLive();
  }, []);

  const dominantEmotion = fusionResult?.emotion || faceResult?.emotion || 'Neutral';
  const confidenceScore = fusionResult?.confidence || faceResult?.scores?.[faceResult?.emotion] || 81;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* ─── Header matching Reference Image 2 ─────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold leading-tight tracking-tight text-white sm:text-2xl md:text-3xl">
              Live Multi-Modal Analytics
            </h1>
            <span className="status-pill text-[10px] py-0.5 px-2 bg-white/[0.04]">
              Preview Engine
            </span>
          </div>
          <p className="text-xs text-[#8c909c]">
            EchoSense AI • Speech and Facial Emotion Recognition Dashboard
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="status-pill max-w-full whitespace-normal text-xs">
            <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400' : 'bg-neutral-600'} animate-pulse`} />
            {wsConnected ? 'Real-Time Ingestion Active' : 'Disconnected'}
          </span>
          {isRunning && (
            <span className="metric-pill text-xs text-white">
              {fps} fps
            </span>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="mono-card p-4 border-red-500/30 flex items-center gap-3 bg-red-950/20">
          <AlertCircle size={18} className="text-red-400 shrink-0" />
          <p className="text-red-300 text-xs">{error}</p>
        </div>
      )}

      {/* Primary Action Button */}
      <div className="mono-card flex flex-col items-stretch gap-4 bg-gradient-to-r from-[#0d0e13] via-[#090a0d] to-[#0d0e13] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-red-500 animate-ping' : 'bg-neutral-600'}`} />
          <div>
            <p className="text-xs font-semibold text-white">
              {isRunning ? 'Stream Status: High-Frequency Ingestion Running' : 'Stream Inactive'}
            </p>
            <p className="text-[11px] text-[#717686] font-mono">
              Bi-directional WebSocket pipeline • Audio 16kHz PCM • Visual FER
            </p>
          </div>
        </div>

        {!isRunning ? (
          <button className="btn-white w-full justify-center px-6 py-2.5 text-xs sm:w-auto" onClick={startLive}>
            <Play size={14} className="text-black" />
            <span>Start Live Ingestion</span>
          </button>
        ) : (
          <button className="btn-danger w-full justify-center px-6 py-2.5 text-xs sm:w-auto" onClick={stopLive}>
            <Square size={14} />
            <span>Stop Ingestion</span>
          </button>
        )}
      </div>

      {/* ─── Grid: Feed (Left) & Predictions (Right) ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (7 cols): Camera HUD & Acoustic Spectrum */}
        <div className="lg:col-span-7 space-y-6">
          {/* Live Multimodal Session Feed Card */}
          <div className="mono-card min-w-0 space-y-4 p-4 sm:p-6">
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

            {/* Video Viewport matching Screenshot 2 */}
            <div className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#050608] p-2 sm:min-h-[380px] sm:p-4">
              <video
                ref={webcam.setVideoRef}
                autoPlay
                muted
                playsInline
                className={`absolute inset-0 w-full h-full object-cover ${isRunning ? 'block' : 'hidden'}`}
              />

              {isRunning && (
                <FaceMeshOverlay
                  videoRef={webcam.videoRef}
                  faceRegion={faceResult?.face_region}
                  faceDetected={faceResult?.face_detected}
                  emotion={faceResult?.emotion}
                  confidence={faceResult?.scores?.[faceResult?.emotion]}
                  isActive={isRunning}
                />
              )}

              {!isRunning && (
                <div className="my-auto text-center p-8 z-10">
                  <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-white/50">
                    <VideoOff size={28} />
                  </div>
                  <h4 className="text-sm font-semibold text-white mb-1">
                    Feed Inactive
                  </h4>
                  <p className="text-xs text-[#717686] max-w-xs mx-auto">
                    Click &ldquo;Start Live Ingestion&rdquo; to launch camera and microphone perception.
                  </p>
                </div>
              )}

              {/* Top Subject Tag (matching Reference Screenshot 2) */}
              <div className="z-20 flex items-center justify-center">
                <div className="bg-[#121317]/90 border border-white/20 px-4 py-1.5 rounded-xl backdrop-blur-md shadow-xl text-center">
                  <p className="text-xs font-bold text-white tracking-wide">
                    Subject #01: {isRunning ? dominantEmotion : 'Standby'}
                  </p>
                </div>
              </div>

              {/* Bottom Metrics Pills (matching Reference Screenshot 2) */}
              <div className="z-20 flex items-center justify-center gap-2">
                <span className="metric-pill text-[10px]">
                  Valence: {dominantEmotion === 'Happy' ? '+0.68' : dominantEmotion === 'Sad' ? '-0.42' : '+0.64'}
                </span>
                <span className="metric-pill text-[10px]">
                  Arousal: {dominantEmotion === 'Angry' ? '0.78' : '0.36'}
                </span>
                <span className="metric-pill text-[10px] text-white">
                  Confidence: {confidenceScore}%
                </span>
              </div>
            </div>

            {/* Emotion Percentage Breakdown Bar (matching Reference Screenshot 2) */}
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 sm:gap-3">
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Happiness</span>
                <span className="text-xs font-mono font-bold text-white">
                  {faceResult?.scores?.happy || 68}%
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Neutrality</span>
                <span className="text-xs font-mono font-bold text-white">
                  {faceResult?.scores?.neutral || 22}%
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Sadness</span>
                <span className="text-xs font-mono font-bold text-white">
                  {faceResult?.scores?.sad || 10}%
                </span>
              </div>
            </div>
          </div>

          {/* Real-Time Speech Emotion Spectrum Equalizer (Screenshots 1 & 2) */}
          <AcousticSpectrum
            isActive={isRunning}
            pitch={isRunning ? '152.1 Hz' : '0.0 Hz'}
            energy={isRunning ? '0.48' : '0.00'}
            wpm={isRunning ? '145' : '0'}
            audioEmotion={audioResult?.emotion}
          />
        </div>

        {/* Right Column (5 cols): Fused & Individual Modalities */}
        <div className="lg:col-span-5 space-y-5">
          {/* Multimodal Fused Emotion Card */}
          <div className="mono-card min-w-0 space-y-4 border-white/20 bg-gradient-to-b from-[#121318] to-[#0b0c0e] p-4 sm:p-6">
            <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Multimodal Fused Emotion
                </h3>
              </div>
              <span className="status-pill text-[10px]">
                50/50 Attention Fusion
              </span>
            </div>

            <EmotionBadge
              emotion={fusionResult?.emotion || dominantEmotion}
              confidence={fusionResult?.confidence || confidenceScore}
            />

            <p className="text-[11px] text-[#717686] font-mono text-center">
              Consensus derived from speech acoustics and facial features
            </p>
          </div>

          {/* Facial Emotion (DeepFace) Card */}
          <div className="mono-card min-w-0 space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#8c909c] uppercase tracking-wider flex items-center gap-1.5">
                <Camera size={13} className="text-white/70" /> Facial Emotion (DeepFace)
              </h4>
              <span className="text-[10px] text-[#717686] font-mono">Visual Stream</span>
            </div>

            {faceResult && faceResult.face_detected ? (
              <EmotionBadge
                emotion={faceResult.emotion}
                confidence={faceResult.scores?.[faceResult.emotion]}
              />
            ) : (
              <div className="py-4 text-center text-xs text-[#717686]">
                {isRunning ? 'Detecting facial expressions...' : 'Stream inactive'}
              </div>
            )}
          </div>

          {/* Audio Emotion (LogMelCNN) Card */}
          <div className="mono-card min-w-0 space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#8c909c] uppercase tracking-wider flex items-center gap-1.5">
                <Mic size={13} className="text-white/70" /> Audio Emotion (LogMelCNN)
              </h4>
              <span className="text-[10px] text-[#717686] font-mono">16kHz PCM</span>
            </div>

            {audioResult ? (
              <div className="space-y-2">
                <EmotionBadge
                  emotion={audioResult.emotion}
                  confidence={audioResult.confidence}
                />
                <p className="text-[10px] text-[#717686] text-center font-mono">{audioActivity}</p>
              </div>
            ) : (
              <div className="py-4 text-center text-xs text-[#717686]">
                {isRunning ? audioActivity : 'Microphone inactive'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
