'use client';

import React from 'react';
import { COLORS } from './GestureCanvas';

interface ToolbarHUDProps {
  currentColorIdx: number;
  setCurrentColorIdx: (idx: number) => void;
  brushSize: number;
  setBrushSize: (size: number) => void;
  gesture: string;
  onClear: () => void;
  onSave: () => void;
  onUndo: () => void;
  isActive: boolean;
}

const GESTURE_LABELS: Record<string, { label: string; color: string; icon: string }> = {
  'DRAW': { label: 'DRAWING', color: '#00f0ff', icon: '✏️' },
  'ERASE': { label: 'ERASING', color: '#ff0066', icon: '🧹' },
  'MOVE': { label: 'MOVING', color: '#facc15', icon: '✋' },
  'IDLE': { label: 'IDLE', color: '#94a3b8', icon: '🖐️' },
  'CLEAR': { label: 'CLEARING', color: '#f97316', icon: '✊' },
  'SAVE': { label: 'SAVING', color: '#10b981', icon: '👍' },
  'CYCLE_COLOR': { label: 'COLOR CYCLE', color: '#a855f7', icon: '🎨' },
  'UNKNOWN': { label: 'DETECTING...', color: '#475569', icon: '👁️' },
};

export default function ToolbarHUD({
  currentColorIdx,
  setCurrentColorIdx,
  brushSize,
  setBrushSize,
  gesture,
  onClear,
  onSave,
  onUndo,
  isActive
}: ToolbarHUDProps) {
  const gestureInfo = GESTURE_LABELS[gesture] || GESTURE_LABELS['UNKNOWN'];

  return (
    <>
      {/* Gesture Guide — separate floating panel on right side */}
      <div className="gesture-guide-panel" style={{ opacity: isActive ? 1 : 0.4 }}>
        <div className="corner-bracket cb-tl" />
        <div className="corner-bracket cb-tr" />
        <div className="corner-bracket cb-bl" />
        <div className="corner-bracket cb-br" />

        <div className="guide-title">GESTURE CONTROLS</div>
        <div className="guide-list">
          <div className="guide-item">
            <span className="guide-key">1 FINGER</span>
            <span className="guide-label">Draw</span>
          </div>
          <div className="guide-item">
            <span className="guide-key">2 FINGERS</span>
            <span className="guide-label">Erase</span>
          </div>
          <div className="guide-item">
            <span className="guide-key">PINCH</span>
            <span className="guide-label">Move</span>
          </div>
          <div className="guide-item">
            <span className="guide-key">3 FINGERS</span>
            <span className="guide-label">Color</span>
          </div>
          <div className="guide-item">
            <span className="guide-key">FIST</span>
            <span className="guide-label">Clear</span>
          </div>
          <div className="guide-item">
            <span className="guide-key">THUMB UP</span>
            <span className="guide-label">Save</span>
          </div>
        </div>
      </div>

      {/* Main Toolbar */}
      <div className="toolbar-hud" style={{ opacity: isActive ? 1 : 0.5 }}>
        {/* Corner brackets */}
        <div className="corner-bracket cb-tl" />
        <div className="corner-bracket cb-tr" />
        <div className="corner-bracket cb-bl" />
        <div className="corner-bracket cb-br" />

        {/* Current Mode Indicator */}
        <div className="toolbar-section">
          <div className="mode-indicator" style={{ borderColor: `${gestureInfo.color}40` }}>
            <span className="mode-icon">{gestureInfo.icon}</span>
            <span className="mode-label" style={{ color: gestureInfo.color }}>
              {gestureInfo.label}
            </span>
            <div className="mode-dot" style={{ backgroundColor: gestureInfo.color }} />
          </div>
        </div>

        <div className="toolbar-divider" />

        {/* Color Palette */}
        <div className="toolbar-section">
          <div className="color-palette">
            {COLORS.map((c, i) => (
              <button
                key={c}
                onClick={() => setCurrentColorIdx(i)}
                className="color-dot"
                style={{
                  backgroundColor: c,
                  borderColor: i === currentColorIdx ? '#ffffff' : 'transparent',
                  transform: i === currentColorIdx ? 'scale(1.25)' : 'scale(1)',
                  boxShadow: i === currentColorIdx ? `0 0 12px ${c}` : 'none'
                }}
              />
            ))}
          </div>
        </div>

        <div className="toolbar-divider" />

        {/* Brush Size */}
        <div className="toolbar-section brush-section">
          <span className="brush-label">SIZE</span>
          <input
            type="range"
            min="2"
            max="20"
            value={brushSize}
            onChange={e => setBrushSize(Number(e.target.value))}
            className="brush-slider"
          />
          <span className="brush-value">{brushSize}px</span>
        </div>

        <div className="toolbar-divider" />

        {/* Action Buttons */}
        <div className="toolbar-section action-buttons">
          <button onClick={onUndo} className="action-btn" title="Undo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/>
            </svg>
          </button>
          <button onClick={onClear} className="action-btn action-btn-danger" title="Clear Canvas">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
            </svg>
          </button>
          <button onClick={onSave} className="action-btn action-btn-success" title="Save as PNG">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
          </button>
        </div>
      </div>
    </>
  );
}
