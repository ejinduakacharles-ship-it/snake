import React, { useState, useEffect, useRef, useCallback } from 'react';
import { SnakeGrid } from './components/SnakeGrid';
import { ControlPanel } from './components/ControlPanel';
import { AnalyticsPanel } from './components/AnalyticsPanel';
import { sysAudio } from './utils/AudioEngine';

interface Position {
  x: number;
  y: number;
}

interface LogEntry {
  id: string;
  time: string;
  msg: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

export default function App() {
  // Game Configurations
  const [gridSize, setGridSize] = useState<number>(20);
  const [speed, setSpeed] = useState<number>(80); // in ms
  const [mode, setMode] = useState<'sandbox' | 'production' | 'chaos'>('production');
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Game Engine State
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [snake, setSnake] = useState<Position[]>([]);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [obstacles, setObstacles] = useState<Position[]>([]);
  const [direction, setDirection] = useState<string>('UP');
  
  // Game Metrics
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('snake_pro_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [apm, setApm] = useState<number>(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  
  // Charts History
  const [historyScore, setHistoryScore] = useState<number[]>(new Array(20).fill(0));
  const [historyApm, setHistoryApm] = useState<number[]>(new Array(20).fill(0));

  // Mobile navigation tab
  const [activeMobileTab, setActiveMobileTab] = useState<'dashboard' | 'game' | 'settings'>('game');

  // Input Buffering & Timing References
  const directionRef = useRef<string>('UP');
  const lastPressedDirection = useRef<string>('UP');
  const actionTimesRef = useRef<number[]>([]);
  const gameLoopRef = useRef<any>(null);
  const logsEndRef = useRef<HTMLDivElement | null>(null);

  // Format current timestamp
  const getTimestamp = () => {
    const d = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${d.getMilliseconds().toString().slice(0, 2)}`;
  };

  // Add event logger
  const logEvent = useCallback((msg: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const entry: LogEntry = {
      id: Math.random().toString(36).substring(2, 9),
      time: getTimestamp(),
      msg,
      type
    };
    setLogs((prev) => [...prev.slice(-30), entry]); // Cap at 30 items
  }, []);

  // Autoscroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  // Handle APM calculations
  const recordAction = useCallback(() => {
    const now = Date.now();
    actionTimesRef.current.push(now);
    // Keep action timestamps only within last 60 seconds
    actionTimesRef.current = actionTimesRef.current.filter(t => now - t < 60000);
    setApm(actionTimesRef.current.length);
  }, []);

  // Initialize game on boot
  useEffect(() => {
    logEvent('S.N.A.K.E. Core System Engine initialized.', 'info');
    logEvent('Select system parameters and click [Deploy App] to run thread.', 'info');
  }, [logEvent]);

  // Track scoring and APM history once per second for graphing
  useEffect(() => {
    const historyInterval = setInterval(() => {
      const now = Date.now();
      actionTimesRef.current = actionTimesRef.current.filter(t => now - t < 60000);
      const currentApm = actionTimesRef.current.length;
      
      setApm(currentApm);
      setHistoryScore((prev) => [...prev.slice(1), score]);
      setHistoryApm((prev) => [...prev.slice(1), currentApm]);
    }, 1000);

    return () => clearInterval(historyInterval);
  }, [score]);

  // Spawns food at empty coordinate
  const generateNewFood = useCallback((currentSnake: Position[], currentObstacles: Position[]): Position => {
    while (true) {
      const newFood = {
        x: Math.floor(Math.random() * gridSize),
        y: Math.floor(Math.random() * gridSize)
      };

      const hitsSnake = currentSnake.some(s => s.x === newFood.x && s.y === newFood.y);
      const hitsObstacle = currentObstacles.some(o => o.x === newFood.x && o.y === newFood.y);

      if (!hitsSnake && !hitsObstacle) {
        return newFood;
      }
    }
  }, [gridSize]);

  // Spawns obstacles in Chaos Monkey mode
  const generateObstacles = useCallback((currentSnake: Position[], foodPos: Position): Position[] => {
    const obsCount = Math.floor(gridSize * 0.7); // Dynamic obstacle count based on grid size
    const newObstacles: Position[] = [];

    while (newObstacles.length < obsCount) {
      const obstacle = {
        x: Math.floor(Math.random() * gridSize),
        y: Math.floor(Math.random() * gridSize)
      };

      // Keep safe zone around snake head (which is at the center)
      const hitsHeadArea = Math.abs(obstacle.x - gridSize / 2) < 3 && Math.abs(obstacle.y - gridSize / 2) < 3;
      const hitsSnake = currentSnake.some(s => s.x === obstacle.x && s.y === obstacle.y);
      const hitsFood = obstacle.x === foodPos.x && obstacle.y === foodPos.y;
      const hitsExisting = newObstacles.some(o => o.x === obstacle.x && o.y === obstacle.y);

      if (!hitsHeadArea && !hitsSnake && !hitsFood && !hitsExisting) {
        newObstacles.push(obstacle);
      }
    }
    return newObstacles;
  }, [gridSize]);

  // Start Game (Deploy Process)
  const startGame = () => {
    sysAudio.playBoot();
    
    // Spawn snake in middle moving up
    const mid = Math.floor(gridSize / 2);
    const initialSnake = [
      { x: mid, y: mid },
      { x: mid, y: mid + 1 },
      { x: mid, y: mid + 2 }
    ];

    directionRef.current = 'UP';
    lastPressedDirection.current = 'UP';
    setDirection('UP');
    
    const initialFood = { x: Math.floor(gridSize / 4), y: Math.floor(gridSize / 4) };
    let initialObstacles: Position[] = [];

    if (mode === 'chaos') {
      initialObstacles = generateObstacles(initialSnake, initialFood);
    }

    setSnake(initialSnake);
    setObstacles(initialObstacles);
    setFood(generateNewFood(initialSnake, initialObstacles));
    setScore(0);
    
    setHistoryScore(new Array(20).fill(0));
    setHistoryApm(new Array(20).fill(0));
    actionTimesRef.current = [];
    setApm(0);

    setIsPlaying(true);
    setIsPaused(false);
    setIsGameOver(false);

    logEvent(`Process PID ${Math.floor(Math.random() * 8000 + 1000)} spawned. Stack allocated.`, 'success');
    if (mode === 'chaos') {
      logEvent(`Chaos Mode: Firewalls spawned at ${initialObstacles.length} nodes.`, 'warning');
    }
  };

  // Pause Game (Suspend Execution)
  const togglePause = () => {
    if (!isPlaying || isGameOver) return;
    const nextPauseState = !isPaused;
    setIsPaused(nextPauseState);
    sysAudio.playPause(nextPauseState);
    logEvent(
      nextPauseState ? 'Execution suspended. Core clock cycles idle.' : 'Execution resumed. Thread synchronized.',
      nextPauseState ? 'warning' : 'info'
    );
  };

  // Terminate Game (Kill Process)
  const terminateGame = () => {
    if (!isPlaying) return;
    sysAudio.playCrash();
    setIsPlaying(false);
    setIsPaused(false);
    setIsGameOver(false);
    logEvent('Thread execution killed by user. PID terminated.', 'error');
  };

  // Trigger game over
  const triggerGameOver = useCallback((reason: string) => {
    sysAudio.playCrash();
    setIsGameOver(true);
    setIsPlaying(false);
    logEvent(`CRITICAL EXCEPTION: ${reason}`, 'error');
    
    // Check high score
    if (score > highScore) {
      setHighScore(score);
      try {
        localStorage.setItem('snake_pro_high', score.toString());
      } catch {}
      logEvent(`New core throughput record registered: ${score} GB/s!`, 'success');
    }
  }, [score, highScore, logEvent]);

  // Process manual direction inputs (from keyboard or virtual D-pad)
  const handleDirectionInput = useCallback((newDir: string) => {
    if (!isPlaying || isPaused || isGameOver) return;

    const currentDir = directionRef.current;
    
    // Prevent reverse direction crash
    if (newDir === 'UP' && currentDir === 'DOWN') return;
    if (newDir === 'DOWN' && currentDir === 'UP') return;
    if (newDir === 'LEFT' && currentDir === 'RIGHT') return;
    if (newDir === 'RIGHT' && currentDir === 'LEFT') return;

    lastPressedDirection.current = newDir;
    recordAction();
  }, [isPlaying, isPaused, isGameOver, recordAction]);

  // Set up Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent browser default behavior for navigation keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'w', 's', 'a', 'd'].includes(e.key.toLowerCase())) {
        if (isPlaying && !isPaused) {
          e.preventDefault();
        }
      }

      switch (e.key.toLowerCase()) {
        case 'arrowup':
        case 'w':
          handleDirectionInput('UP');
          break;
        case 'arrowdown':
        case 's':
          handleDirectionInput('DOWN');
          break;
        case 'arrowleft':
        case 'a':
          handleDirectionInput('LEFT');
          break;
        case 'arrowright':
        case 'd':
          handleDirectionInput('RIGHT');
          break;
        case ' ':
          e.preventDefault();
          togglePause();
          break;
        case 'escape':
          if (isPlaying) {
            terminateGame();
          }
          break;
        case 'enter':
          if (!isPlaying || isGameOver) {
            startGame();
          }
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlaying, isPaused, isGameOver, handleDirectionInput]);

  // Mobile Swipe Gestures Detection
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  
  const handleTouchStart = (e: React.TouchEvent) => {
    if (!isPlaying || isPaused) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !isPlaying || isPaused) return;
    
    const touch = e.touches[0];
    const diffX = touch.clientX - touchStartRef.current.x;
    const diffY = touch.clientY - touchStartRef.current.y;
    
    const threshold = 30; // Min swipe distance in pixels
    if (Math.abs(diffX) > threshold || Math.abs(diffY) > threshold) {
      if (Math.abs(diffX) > Math.abs(diffY)) {
        // Horizontal swipe
        handleDirectionInput(diffX > 0 ? 'RIGHT' : 'LEFT');
      } else {
        // Vertical swipe
        handleDirectionInput(diffY > 0 ? 'DOWN' : 'UP');
      }
      touchStartRef.current = null; // Clear so it only triggers once per swipe
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  // CORE GAME INTERVAL STEP
  useEffect(() => {
    if (!isPlaying || isPaused || isGameOver) {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
      return;
    }

    const step = () => {
      // Sync reference direction
      const nextDir = lastPressedDirection.current;
      directionRef.current = nextDir;
      setDirection(nextDir);

      setSnake((prevSnake) => {
        if (prevSnake.length === 0) return [];
        const head = prevSnake[0];
        let nextHead = { ...head };

        switch (nextDir) {
          case 'UP': nextHead.y -= 1; break;
          case 'DOWN': nextHead.y += 1; break;
          case 'LEFT': nextHead.x -= 1; break;
          case 'RIGHT': nextHead.x += 1; break;
          default: break;
        }

        // Boundary handling
        if (mode === 'sandbox') {
          // Wrap borders
          if (nextHead.x < 0) nextHead.x = gridSize - 1;
          if (nextHead.x >= gridSize) nextHead.x = 0;
          if (nextHead.y < 0) nextHead.y = gridSize - 1;
          if (nextHead.y >= gridSize) nextHead.y = 0;
        } else {
          // Solid boundary crash check
          if (nextHead.x < 0 || nextHead.x >= gridSize || nextHead.y < 0 || nextHead.y >= gridSize) {
            setTimeout(() => triggerGameOver(`Border collision exception at grid coordinate [${nextHead.x}, ${nextHead.y}].`), 0);
            return prevSnake;
          }
        }

        // Self-collision checks
        // Skip tail segment collision checking if it's not expanding
        const isEating = nextHead.x === food.x && nextHead.y === food.y;
        const bodyCollisionLength = isEating ? prevSnake.length : prevSnake.length - 1;
        const selfCollision = prevSnake.slice(0, bodyCollisionLength).some(s => s.x === nextHead.x && s.y === nextHead.y);

        if (selfCollision) {
          setTimeout(() => triggerGameOver(`Circular buffer collision memory leakage at address segment [${nextHead.x}, ${nextHead.y}].`), 0);
          return prevSnake;
        }

        // Obstacle collision (Chaos Mode)
        if (mode === 'chaos') {
          const obstacleCollision = obstacles.some(obs => obs.x === nextHead.x && obs.y === nextHead.y);
          if (obstacleCollision) {
            setTimeout(() => triggerGameOver(`Firewall blocking rejection at node [${nextHead.x}, ${nextHead.y}].`), 0);
            return prevSnake;
          }
        }

        const newSnake = [nextHead, ...prevSnake];

        if (isEating) {
          // Gained packet, expand and generate new food
          sysAudio.playSuccess();
          setScore((s) => s + 10);
          
          let nextObstacles = [...obstacles];
          
          if (mode === 'chaos' && Math.random() < 0.35) {
            // Spawn extra obstacle occasionally
            const newObs = generateNewFood(newSnake, obstacles);
            nextObstacles.push(newObs);
            setObstacles(nextObstacles);
            logEvent(`Intrusion Alert: Additional firewall node deployed at [${newObs.x}, ${newObs.y}].`, 'warning');
          }
          
          setFood(generateNewFood(newSnake, nextObstacles));
          logEvent(`Packet acquired at grid [${nextHead.x}, ${nextHead.y}]. Throughput expanded by 10 GB/s.`, 'success');
        } else {
          // Remove tail if didn't eat
          newSnake.pop();
        }

        return newSnake;
      });
    };

    gameLoopRef.current = setInterval(step, speed);

    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    };
  }, [isPlaying, isPaused, isGameOver, speed, gridSize, mode, food, obstacles, generateNewFood, triggerGameOver, logEvent]);

  // Custom JSX for icons
  const DashboardIcon = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none">
      <rect x="3" y="3" width="7" height="9" />
      <rect x="14" y="3" width="7" height="5" />
      <rect x="14" y="12" width="7" height="9" />
      <rect x="3" y="16" width="7" height="5" />
    </svg>
  );

  const GameIcon = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none">
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M6 12h4M8 10v4M15 11v.01M18 13v.01" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  const SettingsIcon = () => (
    <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );

  return (
    <div className="dashboard-container">
      {/* 1. TOP HEADER STATUS */}
      <header className="glass-panel header-area">
        <div className="brand-section">
          <svg className="brand-logo" viewBox="0 0 100 100">
            <rect width="100" height="100" rx="20" fill="none" stroke="var(--cyan)" strokeWidth="4" />
            <path d="M25 75h50V50H50V25" fill="none" stroke="var(--cyan)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="50" cy="25" r="5" fill="#ffffff" />
          </svg>
          <div className="brand-title">
            <span>S.N.A.K.E. Pro</span>
            <span className="brand-subtitle">SYSTEM NETWORK ACCELERATION & KINETIC ENGINE</span>
          </div>
        </div>

        <div className="system-ticker">
          <div className="ticker-item">
            <span className="ticker-label">Buffer Length</span>
            <span className="ticker-val cyan-glow">{isPlaying ? snake.length : '0'} segs</span>
          </div>
          <div className="ticker-item">
            <span className="ticker-label">Core Load</span>
            <span className="ticker-val green-glow">{isPlaying ? `${((snake.length / (gridSize * gridSize)) * 100).toFixed(1)}%` : '0.0%'}</span>
          </div>
          <div className="ticker-item">
            <span className="ticker-label">Current Clock</span>
            <span className="ticker-val orange-glow">{1000 / speed} Hz</span>
          </div>
        </div>
      </header>

      {/* 2. LEFT SIDEBAR CONFIG (Hidden on mobile dashboard/game tabs) */}
      <div className={`left-area-wrapper ${activeMobileTab === 'settings' ? 'active-mobile-view' : 'mobile-hidden'}`}>
        <ControlPanel
          gridSize={gridSize}
          setGridSize={setGridSize}
          speed={speed}
          setSpeed={setSpeed}
          mode={mode}
          setMode={setMode}
          isPlaying={isPlaying}
          isPaused={isPaused}
          onStart={startGame}
          onPause={togglePause}
          onTerminate={terminateGame}
          isMuted={isMuted}
          setIsMuted={setIsMuted}
          onDirectionInput={handleDirectionInput}
        />
      </div>

      {/* 3. CENTER VIEWPORT / GAME CANVAS */}
      <div 
        className={`center-area ${activeMobileTab === 'game' ? 'active-mobile-view' : 'mobile-hidden'}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div className="glass-panel viewport-panel" style={{ flex: 1 }}>
          <SnakeGrid
            gridSize={gridSize}
            snake={snake}
            food={food}
            obstacles={obstacles}
            direction={direction}
            isGameOver={isGameOver}
            mode={mode}
          />

          {/* Start Screen Overlay */}
          {!isPlaying && !isGameOver && (
            <div className="overlay-container">
              <h2 className="overlay-title">System Inactive</h2>
              <p className="overlay-desc">
                S.N.A.K.E. operational core is loaded. System buffer is currently unallocated. Click deploy to start stream process thread.
              </p>
              <button className="overlay-btn" onClick={startGame}>
                Deploy Process
              </button>
            </div>
          )}

          {/* Game Over Screen Overlay */}
          {isGameOver && (
            <div className="overlay-container" style={{ border: '1px solid rgba(239, 68, 68, 0.4)' }}>
              <h2 className="overlay-title" style={{ color: 'var(--red)', textShadow: '0 0 15px rgba(239, 68, 68, 0.4)' }}>
                Thread Dumped
              </h2>
              <p className="overlay-desc">
                Process crashed with critical error exceptions. Buffer memory discarded. Telemetry log dumped below.
              </p>
              <div style={{ display: 'flex', gap: '15px', marginBottom: '24px' }}>
                <div>
                  <span className="ticker-label">Total Throughput</span>
                  <div className="stat-number mono" style={{ fontSize: '1.5rem', color: 'var(--text-hdr)' }}>{score} GB/s</div>
                </div>
                <div style={{ borderLeft: '1px solid var(--border-color)', paddingLeft: '15px' }}>
                  <span className="ticker-label">Record High</span>
                  <div className="stat-number mono" style={{ fontSize: '1.5rem', color: 'var(--green)' }}>{highScore} GB/s</div>
                </div>
              </div>
              <button className="overlay-btn" onClick={startGame} style={{ background: 'linear-gradient(135deg, var(--green), var(--blue))' }}>
                Restart PID
              </button>
            </div>
          )}

          {/* Paused Screen Overlay */}
          {isPlaying && isPaused && (
            <div className="overlay-container" style={{ background: 'rgba(5, 6, 8, 0.75)' }}>
              <h2 className="overlay-title" style={{ color: 'var(--orange)', textShadow: '0 0 15px rgba(249, 115, 22, 0.4)' }}>
                Thread Suspended
              </h2>
              <p className="overlay-desc">
                Operational execution is paused. Thread parameters are preserved in virtual memory.
              </p>
              <button className="overlay-btn" onClick={togglePause} style={{ background: 'linear-gradient(135deg, var(--orange), var(--yellow))' }}>
                Resume Core
              </button>
            </div>
          )}
        </div>

        {/* Console logs output */}
        <div className="glass-panel terminal-panel">
          <div className="section-hdr">Telemetry Console Console</div>
          <div className="terminal-logs">
            {logs.map((log) => (
              <div key={log.id} className="log-entry">
                <span className="log-ts">[{log.time}]</span>
                <span className={`log-msg ${log.type}`}>
                  {log.type === 'error' && '⚡ [CRIT] '}
                  {log.type === 'warning' && '⚠️ [WARN] '}
                  {log.type === 'success' && '✓ [SYS] '}
                  {log.type === 'info' && '⚙ [INFO] '}
                  {log.msg}
                </span>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>
      </div>

      {/* 4. RIGHT SIDEBAR ANALYTICS (Hidden on mobile settings/game tabs) */}
      <div className={`right-area-wrapper ${activeMobileTab === 'dashboard' ? 'active-mobile-view' : 'mobile-hidden'}`}>
        <AnalyticsPanel
          score={score}
          highScore={highScore}
          apm={apm}
          snakeLength={snake.length}
          gridSize={gridSize}
          speed={speed}
          historyScore={historyScore}
          historyApm={historyApm}
        />
      </div>

      {/* 5. BOTTOM TABS NAVIGATION FOR MOBILE DEVICES */}
      <nav className="mobile-tabs">
        <button 
          className={`mobile-tab-btn ${activeMobileTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => { sysAudio.playTick(); setActiveMobileTab('dashboard'); }}
        >
          <DashboardIcon />
          <span>Telemetry</span>
        </button>
        <button 
          className={`mobile-tab-btn ${activeMobileTab === 'game' ? 'active' : ''}`}
          onClick={() => { sysAudio.playTick(); setActiveMobileTab('game'); }}
        >
          <GameIcon />
          <span>Core Grid</span>
        </button>
        <button 
          className={`mobile-tab-btn ${activeMobileTab === 'settings' ? 'active' : ''}`}
          onClick={() => { sysAudio.playTick(); setActiveMobileTab('settings'); }}
        >
          <SettingsIcon />
          <span>Parameters</span>
        </button>
      </nav>

      {/* Mobile-only View CSS injection */}
      <style>{`
        @media (max-width: 768px) {
          .mobile-hidden {
            display: none !important;
          }
          .active-mobile-view {
            display: flex !important;
            flex-direction: column;
            width: 100% !important;
            height: 100% !important;
          }
          .left-area-wrapper, .right-area-wrapper {
            flex: 1;
            overflow-y: auto;
          }
          .left-area, .right-area {
            height: auto;
            overflow-y: visible;
          }
        }
      `}</style>
    </div>
  );
}
