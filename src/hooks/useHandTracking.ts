'use client';

import { useEffect, useState, useRef, useCallback } from 'react';

export interface HandData {
  landmarks: Array<{ x: number; y: number; z: number }>;
  worldLandmarks: Array<{ x: number; y: number; z: number }>;
  handedness: 'Left' | 'Right';
}

export function useHandTracking(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  onFrameResults: (hands: HandData[]) => void
) {
  const [isModelLoading, setIsModelLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState('Initializing hand tracking...');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [fps, setFps] = useState(0);
  const [systemStatus, setSystemStatus] = useState('OFFLINE');

  const handLandmarkerRef = useRef<any>(null);
  const requestRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const frameCountRef = useRef<number>(0);
  const isDestroyedRef = useRef(false);

  // Load MediaPipe model
  useEffect(() => {
    isDestroyedRef.current = false;

    async function loadModel() {
      try {
        setSystemStatus('LOADING');
        setLoadingProgress('Loading hand tracking model (MediaPipe)...');

        const visionModule = await import('@mediapipe/tasks-vision');
        const vision = await visionModule.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm'
        );

        const landmarker = await visionModule.HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.5,
          minHandPresenceConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        handLandmarkerRef.current = landmarker;
        console.log('[GestureCanvas]: MediaPipe Hand Landmarker initialized.');

        if (!isDestroyedRef.current) {
          setIsModelLoading(false);
          setSystemStatus('STANDBY');
          setLoadingProgress('Hand tracking model ready.');
        }
      } catch (err) {
        console.error('Error loading hand tracking model:', err);
        if (!isDestroyedRef.current) {
          setLoadingProgress('Failed to load hand tracking model.');
          setSystemStatus('ERROR');
        }
      }
    }

    loadModel();

    return () => {
      isDestroyedRef.current = true;
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
      if (handLandmarkerRef.current) {
        handLandmarkerRef.current.close();
      }
    };
  }, []);

  // Start camera stream
  const startCamera = useCallback(async () => {
    if (!videoRef.current) return;

    try {
      setSystemStatus('CAMERA INIT');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
          frameRate: { ideal: 30 }
        },
        audio: false
      });

      videoRef.current.srcObject = stream;
      videoRef.current.addEventListener('loadeddata', () => {
        setIsCameraActive(true);
        setSystemStatus('ACTIVE');
        console.log('[GestureCanvas]: Camera stream established.');
      });
    } catch (err) {
      console.error('Error starting webcam:', err);
      setSystemStatus('CAM ERROR');
      throw err;
    }
  }, [videoRef]);

  // Stop camera stream
  const stopCamera = useCallback(() => {
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
      requestRef.current = null;
    }

    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }

    setIsCameraActive(false);
    setSystemStatus('STANDBY');
  }, [videoRef]);

  // Main processing loop
  useEffect(() => {
    let loopActive = true;
    let lastHandTime = -1;

    const processFrame = async () => {
      if (!loopActive || isDestroyedRef.current) return;

      const video = videoRef.current;
      if (!video || video.readyState < 2) {
        if (loopActive) {
          requestRef.current = requestAnimationFrame(processFrame);
        }
        return;
      }

      // Calculate FPS
      const currentTime = performance.now();
      frameCountRef.current++;
      if (currentTime > lastTimeRef.current + 1000) {
        setFps(Math.round((frameCountRef.current * 1000) / (currentTime - lastTimeRef.current)));
        frameCountRef.current = 0;
        lastTimeRef.current = currentTime;
      }

      let detectedHands: HandData[] = [];
      const landmarker = handLandmarkerRef.current;

      try {
        if (landmarker && video.currentTime !== lastHandTime) {
          lastHandTime = video.currentTime;
          const timestamp = performance.now();
          const results = landmarker.detectForVideo(video, timestamp);

          if (results && results.landmarks && loopActive) {
            detectedHands = results.landmarks.map((landmarksArray: any[], index: number) => {
              const handednessLabel = results.handednesses[index]?.[0]?.categoryName === 'Left' ? 'Right' : 'Left';
              return {
                landmarks: landmarksArray,
                worldLandmarks: results.worldLandmarks[index] || [],
                handedness: handednessLabel as 'Left' | 'Right'
              };
            });
          }
        }

        if (loopActive) {
          onFrameResults(detectedHands);
        }
      } catch (err) {
        console.error('Frame processing error:', err);
      }

      if (isCameraActive && !isDestroyedRef.current && loopActive) {
        requestRef.current = requestAnimationFrame(processFrame);
      }
    };

    if (isCameraActive && !isModelLoading) {
      loopActive = true;
      requestRef.current = requestAnimationFrame(processFrame);
    }

    return () => {
      loopActive = false;
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isCameraActive, isModelLoading, onFrameResults, videoRef]);

  return {
    isModelLoading,
    loadingProgress,
    isCameraActive,
    fps,
    systemStatus,
    startCamera,
    stopCamera
  };
}
