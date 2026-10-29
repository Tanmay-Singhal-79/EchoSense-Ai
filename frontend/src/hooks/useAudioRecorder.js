import { useRef, useState, useCallback, useEffect } from 'react';
import { convertBlobToWav } from '../utils/audioUtils';

/**
 * Hook for microphone recording — records audio and converts to standard 16kHz mono WAV.
 */
export function useAudioRecorder() {
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [error, setError] = useState(null);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef(null);

  const start = useCallback(async () => {
    setError(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setDuration(0);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }

        if (chunksRef.current.length === 0) return;

        setIsProcessing(true);
        try {
          const rawBlob = new Blob(chunksRef.current, { type: mimeType });
          // Convert to standard 16kHz Mono 16-bit PCM WAV
          const wavBlob = await convertBlobToWav(rawBlob, 16000);
          setAudioBlob(wavBlob);
          setAudioUrl(URL.createObjectURL(wavBlob));
        } catch (convErr) {
          console.warn('WAV conversion failed, using raw audio:', convErr);
          const rawBlob = new Blob(chunksRef.current, { type: mimeType });
          setAudioBlob(rawBlob);
          setAudioUrl(URL.createObjectURL(rawBlob));
        } finally {
          setIsProcessing(false);
        }
      };

      recorder.start(250);
      setIsRecording(true);

      const startTime = Date.now();
      timerRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);
    } catch (err) {
      setError(`Microphone access error: ${err.message}`);
    }
  }, []);

  const stop = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, []);

  // Return base64 string for WebSocket or raw transmission
  const getRecordedBase64 = useCallback(async () => {
    if (!audioBlob) return null;
    const buffer = await audioBlob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }, [audioBlob]);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return {
    isRecording,
    isProcessing,
    audioBlob,
    audioUrl,
    error,
    duration,
    start,
    stop,
    getRecordedBase64,
  };
}
