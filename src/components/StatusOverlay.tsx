'use client';

import React from 'react';

interface StatusOverlayProps {
  fps: number;
  systemStatus: string;
  isCameraActive: boolean;
  isModelLoading: boolean;
  loadingProgress: string;
  onToggleCamera: () => void;
  gesture: string;
}

export default function StatusOverlay({
  fps,
  systemStatus,
  isCameraActive,
  isModelLoading,
  loadingProgress,
  onToggleCamera,
  gesture,
}: StatusOverlayProps) {
  return (
    <>
      {/* Loading overlay */}
      {isModelLoading && (
        <div className="loading-overlay">
          <div className="loading-spinner">
            <div className="spinner-ring spinner-ring-outer" />
            <div className="spinner-ring spinner-ring-middle" />
            <div className="spinner-ring spinner-ring-inner">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/>
              </svg>
            </div>
          </div>
          <div className="loading-text">
            <h2>INITIALIZING GESTURE ENGINE</h2>
            <p>{loadingProgress}</p>
          </div>
        </div>
      )}

      {/* Top-left status panel */}
      <div className="status-panel status-panel-left">
        <div className="corner-bracket cb-tl" />
        <div className="corner-bracket cb-tr" />
        <div className="corner-bracket cb-bl" />
        <div className="corner-bracket cb-br" />

        <div className="status-title">
          <div className="status-logo">
            <div className="logo-ring logo-ring-outer" />
            <div className="logo-ring logo-ring-inner" />
          </div>
          <div>
            <h1 className="app-title">GESTURE CANVAS</h1>
            <span className="app-subtitle">AIR DRAWING SYSTEM</span>
          </div>
        </div>

        <div className="status-divider" />

        <div className="status-row">
          <span className="status-label">STATUS</span>
          <span className={`status-value ${isCameraActive ? 'status-active' : 'status-inactive'}`}>
            {systemStatus}
          </span>
        </div>
        <div className="status-row">
          <span className="status-label">FPS</span>
          <span className="status-value status-fps">{fps}</span>
        </div>
        <div className="status-row">
          <span className="status-label">GESTURE</span>
          <span className="status-value status-gesture">{gesture}</span>
        </div>
      </div>

      {/* Top-right camera control */}
      <div className="status-panel status-panel-right">
        <div className="corner-bracket cb-tl" />
        <div className="corner-bracket cb-tr" />
        <div className="corner-bracket cb-bl" />
        <div className="corner-bracket cb-br" />

        <button
          onClick={onToggleCamera}
          className={`camera-btn ${isCameraActive ? 'camera-btn-active' : 'camera-btn-inactive'}`}
        >
          {isCameraActive ? (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
              </svg>
              <span>CAMERA ON</span>
            </>
          ) : (
            <>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="2" y1="2" x2="22" y2="22"/><path d="M7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"/><path d="M14.5 4h-5L7 7"/><circle cx="12" cy="13" r="3"/>
              </svg>
              <span>CAMERA OFF</span>
            </>
          )}
        </button>
      </div>

      {/* Camera offline splash */}
      {!isCameraActive && !isModelLoading && (
        <div className="camera-offline-splash">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#00f0ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="splash-icon">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
          </svg>
          <h3 className="splash-title">Camera Offline</h3>
          <p className="splash-desc">
            Enable camera to start gesture-controlled drawing.
          </p>
          <button onClick={onToggleCamera} className="splash-btn">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>
            </svg>
            START CAMERA
          </button>
        </div>
      )}
    </>
  );
}
