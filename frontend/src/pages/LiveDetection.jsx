import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic, Camera, Play, Square, AlertCircle, VideoOff,
} from 'lucide-react';
import { getWsUrl } from '../services/api';
import { auth } from '../firebase';
import { useWebcam } from '../hooks/useWebcam';
import { convertBlobToWav } from '../utils/audioUtils';
import EmotionBadge from '../components/EmotionBadge';
import FaceMeshOverlay from '../components/FaceMeshOverlay';
import AcousticSpectrum from '../components/AcousticSpectrum';
import { calculateLiveFusion, smoothFaceResult } from '../utils/liveEmotion';

const FACE_RESULT_STALE_MS = 5000;
const AUDIO_RESULT_STALE_MS = 10000;
const FACE_FRAME_TIMEOUT_MS = 8000;

export default function LiveDetection() {
  const [wsConnected, setWsConnected] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [faceResult, setFaceResult] = useState(null);
  const [audioResult, setAudioResult] = useState(null);
  const [audioActivity, setAudioActivity] = useState('Standby');
  const [error, setError] = useState(null);
  const [fps, setFps] = useState(0);
  const [now, setNow] = useState(0);
  const [faceProcessingSlow, setFaceProcessingSlow] = useState(false);

  const wsRef = useRef(null);
  const wsAuthenticatedRef = useRef(false);
  const frameIntervalRef = useRef(null);
  const faceFramePendingRef = useRef(false);
  const faceFrameTimeoutRef = useRef(null);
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
    if (!currentUser) {
      throw new Error('Firebase sign-in is missing. Sign out, then sign in again.');
    }
    const token = await currentUser.getIdToken();
    if (!token) {
      throw new Error('Firebase did not provide a sign-in token. Sign in again.');
    }
    const url = getWsUrl();
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(url);
      wsRef.current = ws;
      let settled = false;
      let authenticated = false;

      const settle = (callback, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(authTimeout);
        callback(value);
      };

      const authTimeout = setTimeout(() => {
        const message = 'The live backend did not confirm sign-in within 15 seconds.';
        setError(message);
        settle(reject, new Error(message));
        ws.close();
      }, 15000);

      ws.onopen = () => {
        try {
          ws.send(JSON.stringify({ type: 'auth', token }));
        } catch (sendError) {
          settle(reject, sendError);
          ws.close();
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'auth_ok') {
            authenticated = true;
            wsAuthenticatedRef.current = true;
            setWsConnected(true);
            setError(null);
            settle(resolve, ws);
          } else if (data.type === 'auth_error') {
            const message = data.error || 'Live detection authentication failed.';
            setError(message);
            settle(reject, new Error(message));
            ws.close();
          } else if (data.type === 'face_result') {
            faceFramePendingRef.current = false;
            clearTimeout(faceFrameTimeoutRef.current);
            setFaceProcessingSlow(false);
            fpsCountRef.current++;
            const receivedAt = Date.now();
            const previousFace = faceResultRef.current
              && receivedAt - faceResultRef.current.receivedAt < FACE_RESULT_STALE_MS
              ? faceResultRef.current
              : null;
            const smoothed = smoothFaceResult(previousFace, data);
            const received = { ...smoothed, receivedAt };
            faceResultRef.current = received;
            setFaceResult(received);
          } else if (data.type === 'audio_result') {
            const received = { ...data, receivedAt: Date.now() };
            audioResultRef.current = received;
            setAudioResult(received);
            setAudioActivity(data.speech_detected
              ? `Acoustic sample: ${data.emotion} (${data.confidence}%)`
              : 'No speech detected; no audio estimate.');
          } else if (data.type === 'multimodal_result') {
            if (data.audio) {
              const received = { ...data.audio, receivedAt: Date.now() };
              audioResultRef.current = received;
              setAudioResult(received);
              setAudioActivity(received.speech_detected
                ? `Acoustic sample: ${received.emotion} (${received.confidence}%)`
                : 'No speech detected; no audio estimate.');
            }
            if (data.face) {
              const smoothed = smoothFaceResult(faceResultRef.current, data.face);
              const received = { ...smoothed, receivedAt: Date.now() };
              faceResultRef.current = received;
              setFaceResult(received);
            }
          } else if (data.type === 'audio_error') {
            console.warn('Audio chunk error:', data.error);
          } else if (data.type === 'face_error') {
            faceFramePendingRef.current = false;
            clearTimeout(faceFrameTimeoutRef.current);
            setFaceProcessingSlow(false);
            console.warn('Face error:', data.error);
          }
        } catch (err) {
          console.error('WS parse error:', err);
        }
      };

      ws.onclose = (event) => {
        faceFramePendingRef.current = false;
        clearTimeout(faceFrameTimeoutRef.current);
        setFaceProcessingSlow(false);
        wsAuthenticatedRef.current = false;
        setWsConnected(false);
        const isCurrentSocket = wsRef.current === ws;
        if (isCurrentSocket) wsRef.current = null;

        if (!settled) {
          const message = authenticated
            ? `Live backend disconnected (code ${event.code}).`
            : `Live connection closed before sign-in was confirmed (code ${event.code}).`;
          if (authenticated && isCurrentSocket) setError(message);
          settle(reject, new Error(message));
        } else if (authenticated && isCurrentSocket) {
          setError(`Live backend disconnected (code ${event.code}).`);
        }
      };

      ws.onerror = () => {
        setWsConnected(false);
        if (!settled) {
          const message = 'Could not open the live WebSocket. Check the backend connection and sign-in.';
          setError(message);
          settle(reject, new Error(message));
        } else if (authenticated) {
          setError('The live WebSocket was interrupted. Stop and restart live detection.');
        }
      };
    });
  }, []);

  // Continuous speech chunk capture with WAV conversion
  const startAudioCapture = () => {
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
    faceResultRef.current = null;
    audioResultRef.current = null;
    faceFramePendingRef.current = false;
    setFaceProcessingSlow(false);
    setNow(Date.now());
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

    try {
      await connectWs();
    } catch (err) {
      webcam.stop();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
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
      if (faceFramePendingRef.current) return;
      const b64 = webcam.captureBase64();
      if (b64) {
        faceFramePendingRef.current = true;
        try {
          wsRef.current.send(JSON.stringify({ type: 'face_frame', data: b64 }));
          faceFrameTimeoutRef.current = setTimeout(() => {
            setFaceProcessingSlow(true);
          }, FACE_FRAME_TIMEOUT_MS);
        } catch (sendError) {
          faceFramePendingRef.current = false;
          setError(sendError.message || 'Could not send a camera frame.');
        }
      }
    }, 400);

    startAudioCapture();

    fpsTimerRef.current = setInterval(() => {
      setFps(fpsCountRef.current);
      setNow(Date.now());
      fpsCountRef.current = 0;
    }, 1000);
  };

  const stopLive = () => {
    setIsRunning(false);
    webcam.stop();

    if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
    if (faceFrameTimeoutRef.current) clearTimeout(faceFrameTimeoutRef.current);
    faceFramePendingRef.current = false;
    setFaceProcessingSlow(false);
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
      const ws = wsRef.current;
      wsRef.current = null;
      wsAuthenticatedRef.current = false;
      ws.close();
    }
    setWsConnected(false);
    setAudioActivity('Standby');
  };

  useEffect(() => {
    return () => stopLive();
  }, []);

  const currentFaceResult = isRunning && faceResult?.face_detected
    && now - faceResult.receivedAt < FACE_RESULT_STALE_MS
    ? faceResult
    : null;
  const currentAudioResult = isRunning && audioResult
    && now - audioResult.receivedAt < AUDIO_RESULT_STALE_MS
    ? audioResult
    : null;
  const fusionResult = calculateLiveFusion(currentFaceResult, currentAudioResult);
  const dominantEmotion = fusionResult?.emotion;
  const confidenceScore = fusionResult?.confidence;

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
                Experimental score blend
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
                  faceRegion={currentFaceResult?.face_region}
                  faceDetected={Boolean(currentFaceResult)}
                  emotion={currentFaceResult?.emotion}
                  confidence={currentFaceResult?.scores?.[currentFaceResult?.emotion]}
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
                    Subject #01: {isRunning ? (dominantEmotion || 'Awaiting both samples') : 'Standby'}
                  </p>
                </div>
              </div>

              {/* Bottom Metrics Pills (matching Reference Screenshot 2) */}
              <div className="z-20 flex items-center justify-center gap-2">
                {confidenceScore !== undefined && (
                  <span className="metric-pill text-[10px] text-white">
                    Top-class score: {confidenceScore}%
                  </span>
                )}
              </div>
            </div>

            {/* Emotion Percentage Breakdown Bar (matching Reference Screenshot 2) */}
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 sm:gap-3">
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Happiness</span>
                <span className="text-xs font-mono font-bold text-white">
                  {currentFaceResult?.scores?.happy?.toFixed(1) ?? '—'}{currentFaceResult ? '%' : ''}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Neutrality</span>
                <span className="text-xs font-mono font-bold text-white">
                  {currentFaceResult?.scores?.neutral?.toFixed(1) ?? '—'}{currentFaceResult ? '%' : ''}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                <span className="text-xs text-[#8c909c]">Sadness</span>
                <span className="text-xs font-mono font-bold text-white">
                  {currentFaceResult?.scores?.sad?.toFixed(1) ?? '—'}{currentFaceResult ? '%' : ''}
                </span>
              </div>
            </div>
          </div>

          {/* Real-Time Speech Emotion Spectrum Equalizer (Screenshots 1 & 2) */}
          <AcousticSpectrum
            isActive={isRunning}
            audioEmotion={currentAudioResult?.speech_detected ? currentAudioResult.emotion : null}
            showSpectrum={false}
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
                {fusionResult?.method || 'Waiting for fresh samples'}
              </span>
            </div>

            {fusionResult ? (
              <EmotionBadge
                emotion={dominantEmotion}
                confidence={confidenceScore}
                confidenceLabel="Score"
              />
            ) : (
              <div className="py-4 text-center text-xs text-[#717686]">
                Waiting for a fresh face result and a speech sample. No single-modality fallback is shown.
              </div>
            )}

            <p className="text-[11px] text-[#717686] font-mono text-center">
              Model estimates from expression and voice patterns; not verified feelings or classroom assessments.
            </p>
          </div>

          {/* Facial Emotion (DeepFace) Card */}
          <div className="mono-card min-w-0 space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-[#8c909c] uppercase tracking-wider flex items-center gap-1.5">
                <Camera size={13} className="text-white/70" /> Facial Expression Estimate
              </h4>
              <span className="text-[10px] text-[#717686] font-mono">Visual Stream</span>
            </div>

            {currentFaceResult ? (
              <EmotionBadge
                emotion={currentFaceResult.emotion}
                confidence={currentFaceResult.scores?.[currentFaceResult.emotion]}
                confidenceLabel="Score"
              />
            ) : (
              <div className="py-4 text-center text-xs text-[#717686]">
                {isRunning
                  ? faceProcessingSlow
                    ? 'Face analysis is taking longer than expected...'
                    : 'Detecting facial expressions...'
                  : 'Stream inactive'}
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

            {currentAudioResult?.speech_detected ? (
              <div className="space-y-2">
                <EmotionBadge
                  emotion={currentAudioResult.emotion}
                  confidence={currentAudioResult.confidence}
                  confidenceLabel="Score"
                />
                <p className="text-[10px] text-[#717686] text-center font-mono">{audioActivity}</p>
              </div>
            ) : (
              <div className="py-4 text-center text-xs text-[#717686]">
                {currentAudioResult
                  ? 'No speech detected in the latest sample; no emotion estimate.'
                  : isRunning
                    ? (audioResult ? 'Waiting for a fresh audio sample...' : audioActivity)
                    : 'Microphone inactive'}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
