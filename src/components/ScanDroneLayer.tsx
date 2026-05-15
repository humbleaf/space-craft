'use client';

import { useMemo } from 'react';
import { ScanDrone } from '@/lib/types';

const BASE_CELL = 24;

interface Props {
  drone: ScanDrone | undefined;
  zoom: number;
}

export default function ScanDroneLayer({ drone, zoom }: Props) {
  if (!drone || !drone.active) return null;

  const gridPx = BASE_CELL * zoom;
  const rangePx = gridPx * (drone.range || 5);

  // Show drone as a small bright dot with a pulsating scan ring
  return (
    <div
      className="absolute pointer-events-none"
      style={{
        left: drone.x * gridPx,
        top: drone.y * gridPx,
        width: gridPx,
        height: gridPx,
        zIndex: 50,
      }}
    >
      {/* Drone dot */}
      <div
        className="absolute rounded-full"
        style={{
          left: '30%',
          top: '30%',
          width: '40%',
          height: '40%',
          backgroundColor: '#00ffff',
          boxShadow: '0 0 6px #00ffff, 0 0 12px #00ffff',
        }}
      />
      {/* Scan ring */}
      <div
        className="absolute rounded-full border border-cyan-400/40"
        style={{
          left: '50%',
          top: '50%',
          width: rangePx * 2,
          height: rangePx * 2,
          transform: 'translate(-50%, -50%)',
          animation: 'dronePulse 2s ease-in-out infinite',
        }}
      />
      <style>{`@keyframes dronePulse {
        0%, 100% { opacity: 0.3; transform: translate(-50%, -50%) scale(0.9); }
        50% { opacity: 0.7; transform: translate(-50%, -50%) scale(1.05); }
      }`}</style>
    </div>
  );
}
