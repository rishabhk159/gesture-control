'use client';

import React, { useRef, useEffect } from 'react';

interface HandSkeletonProps {
  hands: Array<{ landmarks: Array<{ x: number; y: number; z: number }> }>;
  isActive: boolean;
}

// MediaPipe hand connections
const CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],       // Index
  [5, 9], [9, 10], [10, 11], [11, 12],  // Middle
  [9, 13], [13, 14], [14, 15], [15, 16], // Ring
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17] // Pinky & Palm
];

export default function HandSkeleton({ hands, isActive }: HandSkeletonProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize to parent
    const parent = canvas.parentElement;
    if (parent) {
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
    }

    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!isActive || hands.length === 0) return;

    hands.forEach(hand => {
      const landmarks = hand.landmarks;

      // Draw skeleton connection lines
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 6;
      ctx.shadowColor = 'rgba(0, 240, 255, 0.4)';

      CONNECTIONS.forEach(([i1, i2]) => {
        const pt1 = landmarks[i1];
        const pt2 = landmarks[i2];
        // Mirror x-axis
        const x1 = (1 - pt1.x) * canvas.width;
        const y1 = pt1.y * canvas.height;
        const x2 = (1 - pt2.x) * canvas.width;
        const y2 = pt2.y * canvas.height;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      });

      // Draw joint nodes
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#00f0ff';

      landmarks.forEach((pt, idx) => {
        const cx = (1 - pt.x) * canvas.width;
        const cy = pt.y * canvas.height;

        // Fingertips get larger dots
        const isTip = [4, 8, 12, 16, 20].includes(idx);
        const radius = isTip ? 4.5 : 2.5;

        ctx.fillStyle = isTip ? '#00f0ff' : 'rgba(0, 240, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        // Extra glow ring on fingertips
        if (isTip) {
          ctx.strokeStyle = 'rgba(0, 240, 255, 0.3)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(cx, cy, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      ctx.shadowBlur = 0;
    });
  }, [hands, isActive]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 20 }}
    />
  );
}
