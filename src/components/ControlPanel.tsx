import React from 'react';
import { sysAudio } from '../utils/AudioEngine';

interface ControlPanelProps {
  gridSize: number;
  setGridSize: (size: number) => void;
  speed: number; // Interval in ms
  setSpeed: (speed: number) => void;
  mode: 'sandbox' | 'production' | 'chaos';
  setMode: (mode: 'sandbox' | 'production' | 'chaos') => void;
  isPlaying: boolean;
  isPaused: boolean;
  onStart: () => void;
  onPause: () => void;
  onTerminate: () => void;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  onDirectionInput: (dir: string) => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  gridSize,
  setGridSize,
  speed,
  setSpeed,
  mode,
  setMode,
  isPlaying,
  isPaused,
  onStart,
  onPause,
  onTerminate,
  isMuted,
  setIsMuted,
  onDirectionInput
}) => {
  
  const handleMuteToggle = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    sysAudio.setMute(nextMute);
    sysAudio.playTick();
  };

  const handleSpeedClick = (value: number) => {
    sysAudio.playTick();
    setSpeed(value);
  };

  const handleSizeClick = (value: number) => {
    sysAudio.playTick();
    setGridSize(value);
  };

  const handleModeClick = (newMode: 'sandbox' | 'production' | 'chaos') => {
    sysAudio.playTick();
    setMode(newMode);
  };

  // Speed labels in Hz (frequency)
  const getSpeedLabel = (ms: number) => {
    if (ms === 120) return '8.3 Hz';
    if (ms === 80) return '12.5 Hz';
    if (ms === 50) return '20.0 Hz';
    return `${(1000 / ms).toFixed(1)} Hz`;
  };

  return (
    <div className="left-area">
      {/* SECTION 1: EXECUTION CONTROLS */}
      <div className="glass-panel sidebar-section">
        <div className="section-hdr">
          <span>Execution Engine</span>
          <span className={`ticker-val ${isPlaying ? (isPaused ? 'orange-glow' : 'green-glow') : 'red-glow'}`} style={{ fontSize: '0.7rem' }}>
            {isPlaying ? (isPaused ? 'SUSPENDED' : 'RUNNING') : 'TERMINATED'}
          </span>
        </div>
        <div className="section-body">
          <div className="btn-toggle-group">
            {!isPlaying ? (
              <button className="sys-btn btn-action btn-start" onClick={onStart}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Deploy App
              </button>
            ) : (
              <button className={`sys-btn btn-action ${isPaused ? 'btn-start' : ''}`} onClick={onPause}>
                {isPaused ? (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    Resume
                  </>
                ) : (
                  <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                    Suspend
                  </>
                )}
              </button>
            )}
            <button 
              className="sys-btn btn-action btn-terminate" 
              onClick={onTerminate} 
              disabled={!isPlaying}
              style={{ opacity: isPlaying ? 1 : 0.4, cursor: isPlaying ? 'pointer' : 'not-allowed' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <rect x="3" y="3" width="18" height="18" rx="2" />
              </svg>
              Kill PID
            </button>
          </div>

          <button className={`sys-btn ${isMuted ? '' : 'active'}`} onClick={handleMuteToggle}>
            {isMuted ? (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Telemetry Audio: Muted
              </>
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M11 5L6 9H2v6h4l5 4V5zM19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Telemetry Audio: Active
              </>
            )}
          </button>
        </div>
      </div>

      {/* SECTION 2: SYSTEM CONFIGURATION */}
      <div className="glass-panel sidebar-section">
        <div className="section-hdr">System Parameters</div>
        <div className="section-body">
          {/* Buffer Grid Size */}
          <div className="input-group">
            <span className="input-label">Buffer Capacity (Grid Size)</span>
            <div className="btn-toggle-group-3">
              <button 
                className={`sys-btn ${gridSize === 15 ? 'active' : ''}`} 
                onClick={() => handleSizeClick(15)}
                disabled={isPlaying}
              >
                15x15
              </button>
              <button 
                className={`sys-btn ${gridSize === 20 ? 'active' : ''}`} 
                onClick={() => handleSizeClick(20)}
                disabled={isPlaying}
              >
                20x20
              </button>
              <button 
                className={`sys-btn ${gridSize === 30 ? 'active' : ''}`} 
                onClick={() => handleSizeClick(30)}
                disabled={isPlaying}
              >
                30x30
              </button>
            </div>
          </div>

          {/* Engine Frequency */}
          <div className="input-group">
            <span className="input-label">Engine Frequency (Speed)</span>
            <div className="btn-toggle-group-3">
              <button 
                className={`sys-btn ${speed === 120 ? 'active' : ''}`} 
                onClick={() => handleSpeedClick(120)}
              >
                Slow
              </button>
              <button 
                className={`sys-btn ${speed === 80 ? 'active' : ''}`} 
                onClick={() => handleSpeedClick(80)}
              >
                Normal
              </button>
              <button 
                className={`sys-btn ${speed === 50 ? 'active' : ''}`} 
                onClick={() => handleSpeedClick(50)}
              >
                Overclocked
              </button>
            </div>
            <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-dark)', marginTop: '2px', textAlign: 'right' }}>
              Selected frequency: {getSpeedLabel(speed)}
            </span>
          </div>

          {/* Security Protocols (Modes) */}
          <div className="input-group">
            <span className="input-label">Security Protocol (Mode)</span>
            <div className="btn-toggle-group-3">
              <button 
                className={`sys-btn ${mode === 'sandbox' ? 'active' : ''}`} 
                onClick={() => handleModeClick('sandbox')}
                disabled={isPlaying}
              >
                Sandbox
              </button>
              <button 
                className={`sys-btn ${mode === 'production' ? 'active' : ''}`} 
                onClick={() => handleModeClick('production')}
                disabled={isPlaying}
              >
                Production
              </button>
              <button 
                className={`sys-btn ${mode === 'chaos' ? 'active' : ''}`} 
                onClick={() => handleModeClick('chaos')}
                disabled={isPlaying}
              >
                Chaos
              </button>
            </div>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-sec)', marginTop: '4px', lineHeight: '1.3' }}>
              {mode === 'sandbox' && 'Sandbox: Wrap-around borders. No data drops.'}
              {mode === 'production' && 'Production: Collision drops thread instantly. Solid firewalls.'}
              {mode === 'chaos' && 'Chaos Monkey: Dynamic firewall obstacles spawned randomly in the core.'}
            </span>
          </div>
        </div>
      </div>

      {/* SECTION 3: VIRTUAL D-PAD FOR MOBILE AND TOUCH DEVICES */}
      <div className="controller-panel">
        <div className="dpad">
          <div className="dpad-center"></div>
          <button className="dpad-btn up" onClick={() => onDirectionInput('UP')}>
            ▲
          </button>
          <button className="dpad-btn down" onClick={() => onDirectionInput('DOWN')}>
            ▼
          </button>
          <button className="dpad-btn left" onClick={() => onDirectionInput('LEFT')}>
            ◀
          </button>
          <button className="dpad-btn right" onClick={() => onDirectionInput('RIGHT')}>
            ▶
          </button>
        </div>
      </div>
    </div>
  );
};
