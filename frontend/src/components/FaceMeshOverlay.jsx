import { useEffect, useRef } from 'react';
import { getEmotionConfig } from '../utils/emotionConfig';

/**
 * High-Tech AI Facial Mesh & Tracking HUD Overlay
 * Renders glowing polygonal constellation dots, landmark connection lines,
 * corner brackets, sweeping scanlines, and floating holographic emotion badges.
 */
export function FaceMeshOverlay({
  videoRef,
  faceRegion,
  faceDetected,
  emotion,
  confidence,
  isActive,
}) {
  const canvasRef = useRef(null);

  // Smooth bounding box interpolation targets
  const boxRef = useRef({
    x: 0,
    y: 0,
    w: 0,
    h: 0,
    active: false,
    alpha: 0,
  });

  const scanLineRef = useRef(0);

  useEffect(() => {
    let animId;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const render = (time) => {
      const video = videoRef?.current;
      if (!video || !isActive) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        animId = requestAnimationFrame(render);
        return;
      }

      // Match canvas resolution to displayed video size
      const rect = video.getBoundingClientRect();
      const displayW = rect.width;
      const displayH = rect.height;

      if (canvas.width !== displayW || canvas.height !== displayH) {
        canvas.width = displayW;
        canvas.height = displayH;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const vidW = video.videoWidth || 640;
      const vidH = video.videoHeight || 480;

      // Scale factors from native video resolution to displayed container
      const scaleX = displayW / vidW;
      const scaleY = displayH / vidH;

      const targetBox = boxRef.current;

      if (faceDetected && faceRegion && faceRegion.w > 0) {
        targetBox.active = true;
        // In video with mirror effect or standard, calculate scaled coords
        const destX = faceRegion.x * scaleX;
        const destY = faceRegion.y * scaleY;
        const destW = faceRegion.w * scaleX;
        const destH = faceRegion.h * scaleY;

        // Smooth Lerp movement
        targetBox.x += (destX - targetBox.x) * 0.35;
        targetBox.y += (destY - targetBox.y) * 0.35;
        targetBox.w += (destW - targetBox.w) * 0.35;
        targetBox.h += (destH - targetBox.h) * 0.35;
        targetBox.alpha += (1.0 - targetBox.alpha) * 0.2;
      } else {
        targetBox.alpha += (0.0 - targetBox.alpha) * 0.1;
        if (targetBox.alpha < 0.02) targetBox.active = false;
      }

      const config = getEmotionConfig(emotion || 'neutral');
      const themeColor = '#ffffff';

      // ─────────────────────────────────────────────────────────────────
      // 1. Draw Target Face HUD Mesh
      // ─────────────────────────────────────────────────────────────────
      if (targetBox.active && targetBox.alpha > 0.05) {
        ctx.save();
        ctx.globalAlpha = targetBox.alpha;

        const bx = targetBox.x;
        const by = targetBox.y;
        const bw = targetBox.w;
        const bh = targetBox.h;

        // 1.1 Glowing Bounding Box Frame (Reference Design)
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 8;

        // Dashed bounding rectangle
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(bx, by, bw, bh);
        ctx.setLineDash([]);

        // 1.2 Futuristic Sci-Fi Corner Brackets
        const bracketLen = Math.min(bw, bh) * 0.22;
        ctx.lineWidth = 3;
        ctx.shadowBlur = 16;

        // Top-Left
        ctx.beginPath();
        ctx.moveTo(bx, by + bracketLen);
        ctx.lineTo(bx, by);
        ctx.lineTo(bx + bracketLen, by);
        ctx.stroke();

        // Top-Right
        ctx.beginPath();
        ctx.moveTo(bx + bw - bracketLen, by);
        ctx.lineTo(bx + bw, by);
        ctx.lineTo(bx + bw, by + bracketLen);
        ctx.stroke();

        // Bottom-Left
        ctx.beginPath();
        ctx.moveTo(bx, by + bh - bracketLen);
        ctx.lineTo(bx, by + bh);
        ctx.lineTo(bx + bracketLen, by + bh);
        ctx.stroke();

        // Bottom-Right
        ctx.beginPath();
        ctx.moveTo(bx + bw - bracketLen, by + bh);
        ctx.lineTo(bx + bw, by + bh);
        ctx.lineTo(bx + bw, by + bh - bracketLen);
        ctx.stroke();

        // 1.3 Animated Vertical Laser Scanline
        scanLineRef.current = (scanLineRef.current + 2.5) % bh;
        const scanY = by + scanLineRef.current;
        const scanGrad = ctx.createLinearGradient(bx, scanY, bx + bw, scanY);
        scanGrad.addColorStop(0, 'rgba(0,0,0,0)');
        scanGrad.addColorStop(0.5, themeColor);
        scanGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = scanGrad;
        ctx.lineWidth = 2;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(bx + 4, scanY);
        ctx.lineTo(bx + bw - 4, scanY);
        ctx.stroke();

        // 1.4 Facial Landmark Constellation Mesh
        // Generate realistic 19-point facial topology inside the bounding box
        const pts = [
          // Forehead / Temples
          { x: bx + bw * 0.25, y: by + bh * 0.18 }, // 0
          { x: bx + bw * 0.50, y: by + bh * 0.14 }, // 1
          { x: bx + bw * 0.75, y: by + bh * 0.18 }, // 2

          // Eyebrows
          { x: bx + bw * 0.32, y: by + bh * 0.28 }, // 3
          { x: bx + bw * 0.68, y: by + bh * 0.28 }, // 4

          // Eyes
          { x: bx + bw * 0.28, y: by + bh * 0.38 }, // 5 (L Eye outer)
          { x: bx + bw * 0.38, y: by + bh * 0.38 }, // 6 (L Eye inner)
          { x: bx + bw * 0.62, y: by + bh * 0.38 }, // 7 (R Eye inner)
          { x: bx + bw * 0.72, y: by + bh * 0.38 }, // 8 (R Eye outer)

          // Nose
          { x: bx + bw * 0.50, y: by + bh * 0.38 }, // 9 (Nose bridge)
          { x: bx + bw * 0.50, y: by + bh * 0.56 }, // 10 (Nose tip)
          { x: bx + bw * 0.42, y: by + bh * 0.58 }, // 11 (Nose left)
          { x: bx + bw * 0.58, y: by + bh * 0.58 }, // 12 (Nose right)

          // Cheeks
          { x: bx + bw * 0.20, y: by + bh * 0.58 }, // 13 (L cheek)
          { x: bx + bw * 0.80, y: by + bh * 0.58 }, // 14 (R cheek)

          // Mouth
          { x: bx + bw * 0.35, y: by + bh * 0.72 }, // 15 (Mouth left)
          { x: bx + bw * 0.50, y: by + bh * 0.70 }, // 16 (Upper lip)
          { x: bx + bw * 0.65, y: by + bh * 0.72 }, // 17 (Mouth right)
          { x: bx + bw * 0.50, y: by + bh * 0.78 }, // 18 (Lower lip)

          // Jaw & Chin
          { x: bx + bw * 0.25, y: by + bh * 0.85 }, // 19 (Jaw L)
          { x: bx + bw * 0.50, y: by + bh * 0.94 }, // 20 (Chin tip)
          { x: bx + bw * 0.75, y: by + bh * 0.85 }, // 21 (Jaw R)
        ];

        // Polygon mesh triangulation edges
        const edges = [
          [0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4],
          [3, 5], [3, 6], [4, 7], [4, 8],
          [5, 6], [7, 8], [6, 9], [7, 9], [9, 10],
          [10, 11], [10, 12], [11, 15], [12, 17],
          [5, 13], [13, 11], [8, 14], [14, 12],
          [15, 16], [16, 17], [15, 18], [17, 18], [16, 18],
          [13, 19], [19, 20], [20, 21], [21, 14],
          [15, 19], [17, 21], [18, 20],
        ];

        // Draw connecting constellation lines
        ctx.strokeStyle = themeColor;
        ctx.lineWidth = 1;
        ctx.shadowBlur = 6;
        ctx.globalAlpha = targetBox.alpha * 0.45;

        for (const [i, j] of edges) {
          const p1 = pts[i];
          const p2 = pts[j];
          if (p1 && p2) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }

        // Draw glowing landmark constellation dots
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 8;
        ctx.globalAlpha = targetBox.alpha * 0.85;

        const pulseScale = 1 + 0.2 * Math.sin(time * 0.005);
        for (const p of pts) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.2 * pulseScale, 0, Math.PI * 2);
          ctx.fill();
        }

        // 1.5 Floating Holographic Header Tag
        const tagText = `${config.label.toUpperCase()} ${confidence ? `• ${confidence}%` : ''}`;
        ctx.font = 'bold 11px monospace';
        const tagWidth = ctx.measureText(tagText).width + 24;
        const tagHeight = 22;
        const tagX = bx + bw / 2 - tagWidth / 2;
        const tagY = Math.max(12, by - tagHeight - 8);

        // Badge pill background
        ctx.globalAlpha = targetBox.alpha * 0.9;
        ctx.fillStyle = 'rgba(10, 10, 20, 0.85)';
        ctx.strokeStyle = themeColor;
        ctx.lineWidth = 1.2;
        ctx.shadowBlur = 10;

        ctx.beginPath();
        ctx.roundRect(tagX, tagY, tagWidth, tagHeight, 6);
        ctx.fill();
        ctx.stroke();

        // Pulsing status dot
        ctx.fillStyle = themeColor;
        ctx.beginPath();
        ctx.arc(tagX + 11, tagY + tagHeight / 2, 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Label text
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 0;
        ctx.fillText(tagText, tagX + 20, tagY + 15);

        ctx.restore();
      } else {
        // ─────────────────────────────────────────────────────────────────
        // 2. Searching Reticle HUD (when searching for face)
        // ─────────────────────────────────────────────────────────────────
        ctx.save();
        const cx = displayW / 2;
        const cy = displayH / 2;
        const radius = Math.min(displayW, displayH) * 0.22;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
        ctx.shadowBlur = 8;

        // Outer rotating dashed ring
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(time * 0.0008);
        ctx.setLineDash([12, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner counter-rotating ring
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-time * 0.0012);
        ctx.setLineDash([6, 14]);
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Central crosshairs
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy);
        ctx.lineTo(cx + 20, cy);
        ctx.moveTo(cx, cy - 20);
        ctx.lineTo(cx, cy + 20);
        ctx.stroke();

        // Text banner
        ctx.font = '10px monospace';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.shadowBlur = 4;
        const statusText = 'AI TRACKING ACTIVE • SCANNING FACE';
        const stW = ctx.measureText(statusText).width;
        ctx.fillText(statusText, cx - stW / 2, cy + radius + 25);

        ctx.restore();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [faceDetected, faceRegion, emotion, confidence, isActive, videoRef]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
    />
  );
}

export default FaceMeshOverlay;
