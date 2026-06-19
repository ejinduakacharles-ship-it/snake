import React, { useMemo } from 'react';

interface AnalyticsPanelProps {
  score: number;
  highScore: number;
  apm: number;
  snakeLength: number;
  gridSize: number;
  speed: number;
  historyScore: number[];
  historyApm: number[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({
  score,
  highScore,
  apm,
  snakeLength,
  gridSize,
  speed,
  historyScore,
  historyApm
}) => {
  // Grid utilization %
  const utilization = useMemo(() => {
    const totalCells = gridSize * gridSize;
    return ((snakeLength / totalCells) * 100).toFixed(2);
  }, [snakeLength, gridSize]);

  // Core temperature calculation based on length, speed, and apm
  const coreTemperature = useMemo(() => {
    const baseTemp = 37.0; // standard idle
    const speedFactor = (120 - speed) * 0.15; // faster speed = higher temp
    const sizeFactor = snakeLength * 0.35; // longer snake = higher load
    const activeFactor = apm * 0.08; // higher apm = more computation
    return (baseTemp + speedFactor + sizeFactor + activeFactor).toFixed(1);
  }, [snakeLength, speed, apm]);

  // SVG Sparkline path generator
  const generatePath = (data: number[], maxVal: number, width: number, height: number) => {
    if (data.length <= 1) return { linePath: '', areaPath: '' };
    
    const max = Math.max(maxVal, ...data, 1);
    const points = data.map((val, index) => {
      const x = (index / (data.length - 1)) * width;
      const y = height - (val / max) * (height - 6) - 3; // Offset padding
      return { x, y };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

    return { linePath, areaPath };
  };

  const scoreChart = useMemo(() => {
    return generatePath(historyScore, highScore, 290, 80);
  }, [historyScore, highScore]);

  const apmChart = useMemo(() => {
    return generatePath(historyApm, 150, 290, 80);
  }, [historyApm]);

  return (
    <div className="right-area">
      {/* SECTION 1: LIVE PERFORMANCE METRICS */}
      <div className="glass-panel sidebar-section">
        <div className="section-hdr">Performance Telemetry</div>
        <div className="section-body">
          <div className="stats-subgrid">
            <div className="stat-cell">
              <span className="stat-title">Throughput</span>
              <span className="stat-number cyan-glow">{score} <span style={{ fontSize: '0.65rem', color: 'var(--text-sec)' }}>GB/s</span></span>
            </div>
            <div className="stat-cell">
              <span className="stat-title">High Score</span>
              <span className="stat-number green-glow">{highScore} <span style={{ fontSize: '0.65rem', color: 'var(--text-sec)' }}>GB/s</span></span>
            </div>
          </div>

          <div className="stats-subgrid">
            <div className="stat-cell">
              <span className="stat-title">APM (Controls)</span>
              <span className="stat-number orange-glow">{apm}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-title">Core Temp</span>
              <span className="stat-number" style={{ color: parseFloat(coreTemperature) > 60 ? 'var(--red)' : 'var(--yellow)' }}>
                {coreTemperature}°C
              </span>
            </div>
          </div>

          <div className="stats-subgrid">
            <div className="stat-cell" style={{ gridColumn: 'span 2' }}>
              <span className="stat-title">Grid Utilization</span>
              <span className="stat-number mono" style={{ fontSize: '1.25rem', color: 'var(--text-main)' }}>
                {utilization}% <span style={{ fontSize: '0.65rem', color: 'var(--text-sec)' }}>({snakeLength} / {gridSize * gridSize} Nodes)</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: GRAPHICAL ANALYTICS */}
      <div className="glass-panel sidebar-section" style={{ flex: 1 }}>
        <div className="section-hdr">Live Visualizer</div>
        <div className="section-body analytics-chart-container">
          
          {/* Chart 1: Data Throughput */}
          <div className="chart-wrapper">
            <div className="chart-header">
              <span className="chart-title">
                <span className="chart-legend-dot green"></span>
                Throughput Growth Rate
              </span>
              <span className="chart-value mono">{score} GB/s</span>
            </div>
            <svg className="chart-svg" viewBox="0 0 290 80" preserveAspectRatio="none">
              <defs>
                <linearGradient id="green-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--green)" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="var(--green)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {scoreChart.areaPath && (
                <path d={scoreChart.areaPath} className="sparkline-area green" />
              )}
              {scoreChart.linePath && (
                <path d={scoreChart.linePath} className="sparkline-path green" />
              )}
            </svg>
          </div>

          {/* Chart 2: Controller Operations (APM) */}
          <div className="chart-wrapper">
            <div className="chart-header">
              <span className="chart-title">
                <span className="chart-legend-dot cyan"></span>
                Interrupt Actions/Min (APM)
              </span>
              <span className="chart-value mono">{apm} APM</span>
            </div>
            <svg className="chart-svg" viewBox="0 0 290 80" preserveAspectRatio="none">
              <defs>
                <linearGradient id="cyan-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {apmChart.areaPath && (
                <path d={apmChart.areaPath} className="sparkline-area cyan" />
              )}
              {apmChart.linePath && (
                <path d={apmChart.linePath} className="sparkline-path cyan" />
              )}
            </svg>
          </div>
          
        </div>
      </div>
    </div>
  );
};
