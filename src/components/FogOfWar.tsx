'use client';

import { useRef, useEffect } from 'react';

interface Props {
  exploredMap: boolean[][] | undefined;
  fogProgress?: number[][] | undefined;
  cellSize: number;
  zoom: number;
}

export default function FogOfWar({ exploredMap, fogProgress, cellSize, zoom }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !exploredMap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mapPx = 128 * cellSize;
    canvas.width = mapPx;
    canvas.height = mapPx;

    // Clear
    ctx.clearRect(0, 0, mapPx, mapPx);

    const hasProgress = fogProgress && fogProgress.length === 128;

    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const explored = exploredMap[y]?.[x];
        if (!explored) {
          // Fully unexplored = solid black fog
          ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        } else if (hasProgress) {
          const progress = fogProgress[y][x];
          if (progress < 1) {
            // Gradual reveal: opacity fades from 0.85 → 0 as progress goes 0.3 → 1
            const opacity = 0.85 * (1 - Math.max(0, (progress - 0.3) / 0.7));
            if (opacity > 0.01) {
              ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
              ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
            }
          }
          // If progress >= 1, fully clear — don't draw anything
        }
      }
    }
  }, [exploredMap, fogProgress, cellSize]);

  if (!exploredMap) return null;

  return (
    <canvas
      ref={canvasRef}
      width={128 * cellSize}
      height={128 * cellSize}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: '100%',
        height: '100%',
        imageRendering: 'pixelated',
        pointerEvents: 'none',
        zIndex: 5,
      }}
    />
  );
}
