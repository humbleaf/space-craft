'use client';

import { useEffect } from 'react';
import { ScanDrone } from '@/lib/types';

const BASE_CELL = 24;
const TICK_MS = 500;

interface Props {
  drones: ScanDrone[];
  zoom: number;
  onTick: () => void;
}

export default function ScanDroneLayer({ drones, zoom, onTick }: Props) {
  const activeDrones = drones.filter((d) => d?.active);

  // Global tick — single interval for all drones on this planet
  useEffect(() => {
    if (activeDrones.length === 0) return;
    const id = setInterval(() => {
      onTick();
    }, TICK_MS);
    return () => clearInterval(id);
  }, [activeDrones.length, onTick]);

  if (activeDrones.length === 0) return null;

  const gridPx = BASE_CELL * zoom;

  return (
    <>
      {activeDrones.map((drone, i) => {
        const left = drone.x * gridPx;
        const top = drone.y * gridPx;
        const breathe = Math.sin(Date.now() / 300 + i * 2) * 0.1 + 1;
        const rangePx = gridPx * (drone.range || 5);
        const color = i === 0 ? '#00e5ff' : '#ff6b35';
        const shadow =
          i === 0
            ? '0 0 8px #00e5ff, 0 0 16px #00e5ff88, inset 0 0 6px #ffffff44'
            : '0 0 8px #ff6b35, 0 0 16px #ff6b3588, inset 0 0 6px #ffffff44';
        return (
          <div
            key={i}
            className="absolute pointer-events-none"
            style={{
              left,
              top,
              width: gridPx,
              height: gridPx,
              zIndex: 50,
            }}
          >
            {/* Drone body */}
            <div
              style={{
                position: 'absolute',
                left: `${15 + (1 - breathe) * 15}%`,
                top: `${15 + (1 - breathe) * 15}%`,
                width: `${breathe * 70}%`,
                height: `${breathe * 70}%`,
                borderRadius: '40% 60% 50% 50% / 60% 40% 60% 50%',
                backgroundColor: color,
                boxShadow: shadow,
                animation: 'droneBreathe 1.5s ease-in-out infinite',
              }}
            />
            {/* Inner core */}
            <div
              style={{
                position: 'absolute',
                left: '35%',
                top: '35%',
                width: '30%',
                height: '30%',
                borderRadius: '50%',
                backgroundColor: '#ffffff',
                boxShadow: '0 0 4px #ffffff',
                animation: 'dronePulseCore 0.8s ease-in-out infinite alternate',
              }}
            />
            {/* Scan ripple */}
            <div
              className="absolute rounded-full border border-cyan-300/30"
              style={{
                left: '50%',
                top: '50%',
                width: rangePx * 2,
                height: rangePx * 2,
                transform: 'translate(-50%, -50%)',
                animation: 'droneRipple 3s ease-out infinite',
              }}
            />
          </div>
        );
      })}
      <style>
        {`@keyframes droneBreathe {
          0%, 100% { transform: scale(1) rotate(0deg); border-radius: 40% 60% 50% 50% / 60% 40% 60% 50%; }
          33% { transform: scale(1.08) rotate(3deg); border-radius: 50% 40% 60% 50% / 40% 50% 40% 60%; }
          66% { transform: scale(0.95) rotate(-2deg); border-radius: 45% 55% 45% 55% / 55% 45% 55% 45%; }
        }
        @keyframes dronePulseCore {
          0% { opacity: 0.6; transform: scale(0.8); }
          100% { opacity: 1; transform: scale(1.2); }
        }
        @keyframes droneRipple {
          0% { opacity: 0.5; transform: translate(-50%, -50%) scale(0.2); }
          40% { opacity: 0.15; }
          100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
        }`}
      </style>
    </>
  );
}
