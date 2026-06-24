'use client';

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from 'react';
import { Point } from '../utils/gestures';

// Neon color palette
const COLORS = [
  '#00f0ff', // Neon Cyan
  '#ff0066', // Neon Pink
  '#10b981', // Neon Green
  '#ff9900', // Neon Orange
  '#a855f7', // Neon Purple
  '#facc15', // Neon Yellow
];

export interface GestureCanvasRef {
  clearCanvas: () => void;
  saveCanvas: () => void;
  undo: () => void;
}

interface GestureCanvasProps {
  hands: Array<{ landmarks: Point[] }>;
  gesture: string;
  isActive: boolean;
  currentColorIdx: number;
  brushSize: number;
}

interface CanvasSnapshot {
  imageData: ImageData;
}

export const GestureCanvas = forwardRef<GestureCanvasRef, GestureCanvasProps>(
  ({ hands, gesture, isActive, currentColorIdx, brushSize }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const lastPointRef = useRef<{ x: number; y: number } | null>(null);
    const lostFramesRef = useRef<number>(0);
    const moveStartRef = useRef<{ x: number; y: number } | null>(null);
    const moveImageDataRef = useRef<ImageData | null>(null);
    const undoStackRef = useRef<CanvasSnapshot[]>([]);
    const lastSnapshotTimeRef = useRef<number>(0);
    const saveCooldownRef = useRef<number>(0);
    const clearCooldownRef = useRef<number>(0);
    const clearHoldStartRef = useRef<number | null>(null);
    const [clearProgress, setClearProgress] = useState<number>(0);
    const [drawMode, setDrawMode] = useState<'draw' | 'erase' | 'move' | 'idle'>('idle');

    const currentColor = COLORS[currentColorIdx % COLORS.length];

    // Save a snapshot for undo
    const saveSnapshot = useCallback(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const now = performance.now();
      if (now - lastSnapshotTimeRef.current < 500) return; // throttle
      lastSnapshotTimeRef.current = now;
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      undoStackRef.current.push({ imageData });
      if (undoStackRef.current.length > 30) undoStackRef.current.shift();
    }, []);

    // Expose methods
    useImperativeHandle(ref, () => ({
      clearCanvas() {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          saveSnapshot();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
      },
      saveCanvas() {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const link = document.createElement('a');
        link.download = `gesture_drawing_${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      },
      undo() {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const snapshot = undoStackRef.current.pop();
        if (snapshot) {
          ctx.putImageData(snapshot.imageData, 0, 0);
        }
      }
    }));

    // Handle canvas resize
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const resizeCanvas = () => {
        const parent = canvas.parentElement;
        if (parent) {
          // Save current content
          const ctx = canvas.getContext('2d');
          let imageData: ImageData | null = null;
          if (ctx && canvas.width > 0 && canvas.height > 0) {
            try {
              imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            } catch { /* ignore */ }
          }
          
          canvas.width = parent.clientWidth;
          canvas.height = parent.clientHeight;

          if (ctx) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // Restore content
            if (imageData) {
              try { ctx.putImageData(imageData, 0, 0); } catch { /* ignore */ }
            }
          }
        }
      };

      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      return () => window.removeEventListener('resize', resizeCanvas);
    }, []);

    // Primary drawing engine loop
    useEffect(() => {
      if (!isActive) {
        lastPointRef.current = null;
        lostFramesRef.current = 0;
        moveStartRef.current = null;
        moveImageDataRef.current = null;
        setDrawMode('idle');
        clearHoldStartRef.current = null;
        setClearProgress(0);
        return;
      }

      if (gesture !== 'CLEAR' && clearHoldStartRef.current !== null) {
        clearHoldStartRef.current = null;
        setClearProgress(0);
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (hands.length === 0) {
        lostFramesRef.current++;
        if (lostFramesRef.current > 8) {
          lastPointRef.current = null;
          moveStartRef.current = null;
          moveImageDataRef.current = null;
          setDrawMode('idle');
        }
        if (clearHoldStartRef.current !== null) {
          clearHoldStartRef.current = null;
          setClearProgress(0);
        }
        return;
      }

      const landmarks = hands[0].landmarks;
      const indexTip = landmarks[8];

      // Map normalized coords to canvas coords (mirrored)
      const canvasX = (1 - indexTip.x) * canvas.width;
      const canvasY = indexTip.y * canvas.height;

      if (gesture === 'DRAW') {
        // === DRAW MODE ===
        if (drawMode !== 'draw') {
          saveSnapshot();
        }
        setDrawMode('draw');
        lostFramesRef.current = 0;
        moveStartRef.current = null;
        moveImageDataRef.current = null;

        ctx.strokeStyle = currentColor;
        ctx.lineWidth = brushSize;
        ctx.globalCompositeOperation = 'source-over';
        ctx.shadowBlur = brushSize * 2;
        ctx.shadowColor = currentColor;

        if (lastPointRef.current) {
          const dist = Math.sqrt(
            Math.pow(canvasX - lastPointRef.current.x, 2) +
            Math.pow(canvasY - lastPointRef.current.y, 2)
          );
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
            ctx.lineTo(canvasX, canvasY);
            ctx.stroke();
          }
        }
        lastPointRef.current = { x: canvasX, y: canvasY };
        ctx.shadowBlur = 0;

      } else if (gesture === 'ERASE') {
        // === ERASE MODE ===
        if (drawMode !== 'erase') {
          saveSnapshot();
        }
        setDrawMode('erase');
        lostFramesRef.current = 0;
        moveStartRef.current = null;
        moveImageDataRef.current = null;

        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.lineWidth = brushSize * 5;
        ctx.shadowBlur = 0;

        if (lastPointRef.current) {
          ctx.beginPath();
          ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
          ctx.lineTo(canvasX, canvasY);
          ctx.stroke();
        }
        lastPointRef.current = { x: canvasX, y: canvasY };

      } else if (gesture === 'MOVE') {
        // === MOVE MODE ===
        setDrawMode('move');
        lostFramesRef.current = 0;
        ctx.globalCompositeOperation = 'source-over';
        ctx.shadowBlur = 0;

        if (!moveStartRef.current) {
          // Beginning of move: capture canvas state
          moveStartRef.current = { x: canvasX, y: canvasY };
          moveImageDataRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
        } else if (moveImageDataRef.current) {
          // Continue moving: compute delta and redraw shifted
          const dx = canvasX - moveStartRef.current.x;
          const dy = canvasY - moveStartRef.current.y;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.putImageData(moveImageDataRef.current, dx, dy);
        }
        lastPointRef.current = null;

      } else if (gesture === 'CLEAR') {
        // === CLEAR ===
        setDrawMode('idle');
        lostFramesRef.current = 0;
        lastPointRef.current = null;
        moveStartRef.current = null;
        moveImageDataRef.current = null;

        if (!clearHoldStartRef.current) {
          clearHoldStartRef.current = performance.now();
          setClearProgress(0);
        } else {
          const elapsed = performance.now() - clearHoldStartRef.current;
          const progress = Math.min(elapsed / 1000, 1);
          setClearProgress(progress);

          if (elapsed >= 1000) {
            const now = performance.now();
            if (now - clearCooldownRef.current > 2000) {
              saveSnapshot();
              ctx.globalCompositeOperation = 'source-over';
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              clearCooldownRef.current = now;
            }
            clearHoldStartRef.current = null;
            setClearProgress(0);
          }
        }

      } else if (gesture === 'SAVE') {
        // === SAVE ===
        setDrawMode('idle');
        lostFramesRef.current = 0;
        lastPointRef.current = null;
        moveStartRef.current = null;
        moveImageDataRef.current = null;

        const now = performance.now();
        if (now - saveCooldownRef.current > 3000) {
          const link = document.createElement('a');
          link.download = `gesture_drawing_${Date.now()}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          saveCooldownRef.current = now;
        }

      } else {
        // === IDLE or UNKNOWN ===
        if (gesture === 'IDLE' || gesture === 'CYCLE_COLOR') {
          // Finalize move if active
          if (moveStartRef.current && moveImageDataRef.current) {
            moveStartRef.current = null;
            moveImageDataRef.current = null;
          }
        }
        lostFramesRef.current++;
        if (lostFramesRef.current > 8) {
          lastPointRef.current = null;
          moveStartRef.current = null;
          moveImageDataRef.current = null;
          setDrawMode('idle');
        }
      }
    }, [hands, isActive, gesture, currentColor, brushSize, drawMode, saveSnapshot]);

    // Tracker cursor position
    const getTrackerPosition = () => {
      if (hands.length === 0 || !canvasRef.current) return null;
      const indexTip = hands[0].landmarks[8];
      return {
        x: (1 - indexTip.x) * canvasRef.current.width,
        y: indexTip.y * canvasRef.current.height
      };
    };

    const tracker = getTrackerPosition();

    return (
      <div className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 30 }}>
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block"
        />

        {/* Brush tracker cursor */}
        {isActive && tracker && (
          <div
            className="gesture-cursor"
            style={{
              left: `${tracker.x}px`,
              top: `${tracker.y}px`,
              width: `${gesture === 'CLEAR' ? 50 : drawMode === 'erase' ? brushSize * 5 : drawMode === 'move' ? 40 : brushSize * 3}px`,
              height: `${gesture === 'CLEAR' ? 50 : drawMode === 'erase' ? brushSize * 5 : drawMode === 'move' ? 40 : brushSize * 3}px`,
              borderColor: gesture === 'CLEAR' ? '#ff0066' : drawMode === 'erase' ? '#ff0066' : drawMode === 'move' ? '#facc15' : currentColor,
              boxShadow: `0 0 15px ${gesture === 'CLEAR' ? 'rgba(255,0,102,0.6)' : drawMode === 'erase' ? 'rgba(255,0,102,0.5)' : drawMode === 'move' ? 'rgba(250,204,21,0.5)' : currentColor}`,
              backgroundColor: drawMode === 'draw' ? `${currentColor}20` : drawMode === 'move' ? 'rgba(250,204,21,0.1)' : 'transparent',
            }}
          >
            {gesture === 'CLEAR' && clearProgress > 0 && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ transform: 'scale(1.3)', position: 'absolute', width: '100%', height: '100%' }}>
                <svg width="40" height="40" style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
                  <circle
                    cx="20"
                    cy="20"
                    r="16"
                    stroke="rgba(255, 0, 102, 0.2)"
                    strokeWidth="3"
                    fill="transparent"
                  />
                  <circle
                    cx="20"
                    cy="20"
                    r="16"
                    stroke="#ff0066"
                    strokeWidth="3"
                    fill="transparent"
                    strokeDasharray={2 * Math.PI * 16}
                    strokeDashoffset={2 * Math.PI * 16 * (1 - clearProgress)}
                  />
                </svg>
                <div style={{
                  position: 'absolute',
                  color: '#ff0066',
                  fontFamily: 'Orbitron, sans-serif',
                  fontSize: '8px',
                  fontWeight: 'bold',
                  textShadow: '0 0 5px rgba(255, 0, 102, 0.8)',
                  top: '-20px',
                  whiteSpace: 'nowrap'
                }}>
                  CLEARING...
                </div>
              </div>
            )}
            {drawMode === 'draw' && gesture !== 'CLEAR' && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={currentColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-icon">
                <path d="m12 19 7-7 3 3-7 7-3-3z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="m2 2 7.586 7.586"/><circle cx="11" cy="11" r="2"/>
              </svg>
            )}
            {drawMode === 'erase' && gesture !== 'CLEAR' && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff0066" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-icon">
                <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>
              </svg>
            )}
            {drawMode === 'move' && gesture !== 'CLEAR' && (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#facc15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="cursor-icon">
                <polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>
              </svg>
            )}
          </div>
        )}
      </div>
    );
  }
);

GestureCanvas.displayName = 'GestureCanvas';
export { COLORS };
export default GestureCanvas;
