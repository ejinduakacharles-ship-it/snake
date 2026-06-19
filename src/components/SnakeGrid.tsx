import React, { useEffect, useRef } from 'react';

interface Position {
  x: number;
  y: number;
}

interface SnakeGridProps {
  gridSize: number;
  snake: Position[];
  food: Position;
  obstacles: Position[];
  direction: string;
  isGameOver: boolean;
  mode: 'sandbox' | 'production' | 'chaos';
}

export const SnakeGrid: React.FC<SnakeGridProps> = ({
  gridSize,
  snake,
  food,
  obstacles,
  direction,
  isGameOver,
  mode
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const resizeCanvas = () => {
      const container = containerRef.current;
      if (!container || !canvas) return;
      const size = Math.min(container.clientWidth, container.clientHeight);
      
      // Handle high DPI screens
      const dpr = window.devicePixelRatio || 1;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Render loop
    const render = () => {
      if (!canvas || !ctx) return;
      const size = canvas.width / (window.devicePixelRatio || 1);
      const cellSize = size / gridSize;

      // Clear Board with deep black grid background
      ctx.fillStyle = '#060709';
      ctx.fillRect(0, 0, size, size);

      // Draw Grid Lines (System network lines)
      ctx.strokeStyle = 'rgba(38, 48, 68, 0.25)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= gridSize; i++) {
        // Vertical lines
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, size);
        ctx.stroke();

        // Horizontal lines
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(size, i * cellSize);
        ctx.stroke();
      }

      // Draw Obstacles (Firewall nodes) in Chaos Monkey mode
      if (mode === 'chaos') {
        obstacles.forEach((obs) => {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
          ctx.fillRect(obs.x * cellSize + 1, obs.y * cellSize + 1, cellSize - 2, cellSize - 2);

          // Draw hazard pattern / cross
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(obs.x * cellSize + 4, obs.y * cellSize + 4);
          ctx.lineTo((obs.x + 1) * cellSize - 4, (obs.y + 1) * cellSize - 4);
          ctx.moveTo((obs.x + 1) * cellSize - 4, obs.y * cellSize + 4);
          ctx.lineTo(obs.x * cellSize + 4, (obs.y + 1) * cellSize - 4);
          ctx.stroke();
        });
      }

      // Draw Food (Data Packet) with pulsing glow
      const pulse = 1 + Math.sin(Date.now() / 150) * 0.15;
      const foodX = food.x * cellSize + cellSize / 2;
      const foodY = food.y * cellSize + cellSize / 2;
      const foodRadius = (cellSize / 2.5) * pulse;

      // Glow outer ring
      const foodGlow = ctx.createRadialGradient(foodX, foodY, 2, foodX, foodY, cellSize * 1.2);
      foodGlow.addColorStop(0, 'rgba(6, 182, 212, 0.8)');
      foodGlow.addColorStop(0.3, 'rgba(6, 182, 212, 0.2)');
      foodGlow.addColorStop(1, 'rgba(6, 182, 212, 0)');
      
      ctx.fillStyle = foodGlow;
      ctx.beginPath();
      ctx.arc(foodX, foodY, cellSize * 1.2, 0, Math.PI * 2);
      ctx.fill();

      // Main core
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(foodX, foodY, foodRadius, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(foodX - foodRadius / 3, foodY - foodRadius / 3, foodRadius / 3, 0, Math.PI * 2);
      ctx.fill();

      // Draw Snake (Data Stream Buffer)
      if (snake.length > 0) {
        snake.forEach((segment, index) => {
          const isHead = index === 0;
          const x = segment.x * cellSize;
          const y = segment.y * cellSize;
          const padding = 2;
          
          // Color gradient from Head to Tail
          const headColor = '#10b981'; // Neon green head
          
          if (isHead) {
            // Draw head glow
            const headX = x + cellSize / 2;
            const headY = y + cellSize / 2;
            const headGlow = ctx.createRadialGradient(headX, headY, 2, headX, headY, cellSize * 1.5);
            headGlow.addColorStop(0, 'rgba(16, 185, 129, 0.5)');
            headGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
            
            ctx.fillStyle = headGlow;
            ctx.beginPath();
            ctx.arc(headX, headY, cellSize * 1.5, 0, Math.PI * 2);
            ctx.fill();

            // Draw Head rounded box
            ctx.fillStyle = headColor;
            ctx.beginPath();
            ctx.roundRect(x + padding, y + padding, cellSize - padding * 2, cellSize - padding * 2, 6);
            ctx.fill();

            // Draw eyes based on direction
            ctx.fillStyle = '#060709';
            const eyeSize = cellSize / 6;
            const eyeOffset = cellSize / 4;
            
            let eye1X = 0, eye1Y = 0, eye2X = 0, eye2Y = 0;
            
            if (direction === 'UP') {
              eye1X = x + eyeOffset; eye1Y = y + eyeOffset;
              eye2X = x + cellSize - eyeOffset; eye2Y = y + eyeOffset;
            } else if (direction === 'DOWN') {
              eye1X = x + eyeOffset; eye1Y = y + cellSize - eyeOffset;
              eye2X = x + cellSize - eyeOffset; eye2Y = y + cellSize - eyeOffset;
            } else if (direction === 'LEFT') {
              eye1X = x + eyeOffset; eye1Y = y + eyeOffset;
              eye2X = x + eyeOffset; eye2Y = y + cellSize - eyeOffset;
            } else if (direction === 'RIGHT') {
              eye1X = x + cellSize - eyeOffset; eye1Y = y + eyeOffset;
              eye2X = x + cellSize - eyeOffset; eye2Y = y + cellSize - eyeOffset;
            }

            ctx.beginPath();
            ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
            ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
            ctx.fill();

            // White center for focus
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(eye1X, eye1Y, eyeSize / 2, 0, Math.PI * 2);
            ctx.arc(eye2X, eye2Y, eyeSize / 2, 0, Math.PI * 2);
            ctx.fill();
            
          } else {
            // Draw Body Segment with color interpolation
            const ratio = index / snake.length;
            
            // Linear interpolate opacity
            ctx.fillStyle = `rgba(16, 185, 129, ${1.0 - ratio * 0.7})`;
            
            // Draw rounded body block
            ctx.beginPath();
            ctx.roundRect(x + padding, y + padding, cellSize - padding * 2, cellSize - padding * 2, 4);
            ctx.fill();

            // Draw data text overlay inside segment on large enough cells
            if (cellSize > 16 && index % 2 === 0) {
              ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
              ctx.font = `bold ${cellSize / 3.5}px monospace`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const binaryChar = (index % 4 === 0) ? '1' : '0';
              ctx.fillText(binaryChar, x + cellSize / 2, y + cellSize / 2);
            }
          }
        });
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [gridSize, snake, food, obstacles, direction, mode]);

  return (
    <div ref={containerRef} className="viewport-panel">
      <div className="canvas-wrapper">
        <canvas ref={canvasRef} className={`game-canvas ${isGameOver ? 'shake-animation' : ''}`} />
      </div>
    </div>
  );
};
