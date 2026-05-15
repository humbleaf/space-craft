'use client';

import { useRef, useEffect } from 'react';

interface Props {
  exploredMap: boolean[][] | undefined;
  cellSize: number;
  zoom: number;
}

export default function FogOfWar({ exploredMap, cellSize, zoom }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !exploredMap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mapPx = 128 * cellSize;
    canvas.width = mapPx;
    canvas.height = mapPx;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, mapPx, mapPx);

    // Cut out explored regions by using destination-out
    ctx.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        if (exploredMap[y][x]) {
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }, [exploredMap, cellSize]);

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
