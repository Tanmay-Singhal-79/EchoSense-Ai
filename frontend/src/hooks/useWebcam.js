import { useRef, useState, useCallback, useEffect } from 'react';

/**
 * Universal Webcam hook with hybrid ref support.
 * Works whether assigned via `ref={webcam.videoRef}` or `ref={webcam.setVideoRef}`.
 */
export function useWebcam() {
  const internalVideoEl = useRef(null);
  const streamRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState(null);

  // Sync video element with stream whenever attached
  const attachStream = useCallback((videoEl, stream) => {
    if (!videoEl || !stream) return;
    try {
      if (videoEl.srcObject !== stream) {
        videoEl.srcObject = stream;
      }
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn('Video auto-play interrupted:', err);
        });
      }
    } catch (e) {
      console.warn('Error attaching media stream to video element:', e);
    }
  }, []);

  // Hybrid callback ref: handles both ref={webcam.videoRef} and webcam.videoRef.current
  const setVideoRef = useCallback(
    (el) => {
      internalVideoEl.current = el;
      if (el && streamRef.current) {
        attachStream(el, streamRef.current);
      }
    },
    [attachStream]
  );

  // Expose videoRef as a proxy/function with .current property
  const videoRef = useCallback(
    (el) => {
      setVideoRef(el);
    },
    [setVideoRef]
  );

  // Maintain .current getter/setter on videoRef
  Object.defineProperty(videoRef, 'current', {
    get: () => internalVideoEl.current,
    set: (el) => setVideoRef(el),
    configurable: true,
  });

  const start = useCallback(async () => {
    setError(null);
    try {
      let stream = streamRef.current;
      if (!stream || stream.getVideoTracks().some((t) => t.readyState === 'ended')) {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        });
        streamRef.current = stream;
      }

      setIsActive(true);

      if (internalVideoEl.current) {
        attachStream(internalVideoEl.current, stream);
      }

      return stream;
    } catch (err) {
      const msg =
        err.name === 'NotAllowedError'
          ? 'Camera permission denied. Please allow camera access in browser.'
          : err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError'
          ? 'No camera found on this device.'
          : err.name === 'NotReadableError' || err.name === 'TrackStartError'
          ? 'Camera is in use by another application (e.g. Acer QuickPanel or Zoom).'
          : `Camera error: ${err.message}`;
      setError(msg);
      setIsActive(false);
      throw new Error(msg);
    }
  }, [attachStream]);

  const stop = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (e) {}
      });
      streamRef.current = null;
    }
    if (internalVideoEl.current) {
      internalVideoEl.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  const captureFrame = useCallback(() => {
    const video = internalVideoEl.current;
    if (!video || !streamRef.current) return null;
    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);
    return new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            // Give the blob a name property so FormData handles it cleanly
            blob.name = 'webcam_snapshot.jpg';
          }
          resolve(blob);
        },
        'image/jpeg',
        0.88
      );
    });
  }, []);

  const captureBase64 = useCallback(() => {
    const video = internalVideoEl.current;
    if (!video || !streamRef.current) return null;
    if (video.readyState < 2 || video.videoWidth === 0) return null;

    const w = video.videoWidth || 640;
    const h = video.videoHeight || 480;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.80);
    const parts = dataUrl.split(',');
    return parts.length > 1 ? parts[1] : null;
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  return {
    videoRef,
    setVideoRef,
    isActive,
    error,
    start,
    stop,
    captureFrame,
    captureBase64,
  };
}
