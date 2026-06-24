'use client';

import React, { useRef, useState, useCallback } from 'react';
import GestureCanvas, { GestureCanvasRef } from '../components/GestureCanvas';
import HandSkeleton from '../components/HandSkeleton';
import ToolbarHUD from '../components/ToolbarHUD';
import StatusOverlay from '../components/StatusOverlay';
import { useHandTracking, HandData } from '../hooks/useHandTracking';
import { detectGesture, GestureSmoother, GestureType } from '../utils/gestures';

export default function Home() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const gestureCanvasRef = useRef<GestureCanvasRef | null>(null);

  const [hands, setHands] = useState<HandData[]>([]);
  const [gesture, setGesture] = useState<GestureType>('UNKNOWN');
  const [currentColorIdx, setCurrentColorIdx] = useState(0);
  const [brushSize, setBrushSize] = useState(6);

  const gestureSmootherRef = useRef(new GestureSmoother(7));
  const colorCooldownRef = useRef<number>(0);

  const {
    isModelLoading,
    loadingProgress,
    isCameraActive,
    fps,
    systemStatus,
    startCamera,
    stopCamera
  } = useHandTracking(
    videoRef,
    useCallback((detectedHands: HandData[]) => {
      setHands(detectedHands);

      if (detectedHands.length > 0) {
        const rawGesture = detectGesture(detectedHands[0].landmarks, detectedHands[0].handedness);
        const smoothed = gestureSmootherRef.current.add(rawGesture);
        setGesture(smoothed);

        // Auto cycle color on 3 fingers
        if (smoothed === 'CYCLE_COLOR') {
          const now = performance.now();
          if (now - colorCooldownRef.current > 800) {
            setCurrentColorIdx(prev => (prev + 1) % 6);
            colorCooldownRef.current = now;
          }
        }
      } else {
        gestureSmootherRef.current.clear();
        setGesture('UNKNOWN');
      }
    }, [])
  );

  const toggleCamera = useCallback(() => {
    if (isCameraActive) stopCamera();
    else startCamera();
  }, [isCameraActive, startCamera, stopCamera]);

  return (
    <div className="app-container">
      {/* Scanline and vignette effects */}
      <div className="cyber-scanlines" />
      <div className="cyber-vignette" />

      {/* Background grid */}
      <div className="bg-grid" />

      {/* Status overlays (loading, FPS, camera control) */}
      <StatusOverlay
        fps={fps}
        systemStatus={systemStatus}
        isCameraActive={isCameraActive}
        isModelLoading={isModelLoading}
        loadingProgress={loadingProgress}
        onToggleCamera={toggleCamera}
        gesture={gesture}
      />

      {/* Full-screen webcam */}
      <div className="webcam-container">
        {/* Radar rings */}
        <div className="radar-rings">
          <div className="radar-ring radar-ring-1" />
          <div className="radar-ring radar-ring-2" />
          <div className="radar-ring radar-ring-3" />
        </div>

        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="webcam-video"
        />

        {/* Hand skeleton overlay */}
        <HandSkeleton hands={hands} isActive={isCameraActive} />

        {/* Gesture drawing canvas */}
        <GestureCanvas
          ref={gestureCanvasRef}
          hands={hands}
          gesture={gesture}
          isActive={isCameraActive}
          currentColorIdx={currentColorIdx}
          brushSize={brushSize}
        />
      </div>

      {/* Toolbar */}
      <ToolbarHUD
        currentColorIdx={currentColorIdx}
        setCurrentColorIdx={setCurrentColorIdx}
        brushSize={brushSize}
        setBrushSize={setBrushSize}
        gesture={gesture}
        onClear={() => gestureCanvasRef.current?.clearCanvas()}
        onSave={() => gestureCanvasRef.current?.saveCanvas()}
        onUndo={() => gestureCanvasRef.current?.undo()}
        isActive={isCameraActive}
      />
    </div>
  );
}
