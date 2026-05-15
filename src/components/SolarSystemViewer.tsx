'use client';

import { useMemo } from 'react';
import { useGameStore } from '@/lib/store';

const TYPE_COLORS: Record<string, string> = {
  Toxic: '#8b4513', Radiated: '#ff4500', Barren: '#8b7355', Desert: '#daa520',
  Tundra: '#b0c4de', Ocean: '#1e90ff', Terran: '#228b22', Gaia: '#00ff7f',
};

const SIZE_SCALE: Record<string, number> = { Tiny: 6, Small: 9, Medium: 13, Large: 18, Huge: 26 };

export default function SolarSystemViewer({ systemId }: { systemId: string }) {
  const state = useGameStore();
  const system = state.systems.find((s) => s.id === systemId);

  if (!system) return null;

  const sunSize = Math.max(24, system.size * 18);

  const orbits = useMemo(() => {
    return system.planets.map((planet, i) => {
      const orbitRadius = 60 + planet.orbit * 35;
      const speed = 20 + planet.orbit * 12;
      const size = SIZE_SCALE[planet.size] || 10;
      const color = TYPE_COLORS[planet.type] || '#888';
      const delay = -(i * 3 + planet.orbit * 2);
      return { ...planet, orbitRadius, speed, size, color, delay };
    });
  }, [system]);

  return (
    <div className="relative w-full bg-black rounded-lg overflow-hidden border border-gray-700" style={{ aspectRatio: '1 / 1' }}>
      {/* Background stars */}
      <div className="absolute inset-0 opacity-40">
        {Array.from({ length: 40 }).map((_, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              width: Math.random() > 0.8 ? 2 : 1,
              height: Math.random() > 0.8 ? 2 : 1,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              opacity: 0.3 + Math.random() * 0.7,
            }}
          />
        ))}
      </div>

      {/* Orbits */}
      <div className="absolute inset-0 flex items-center justify-center">
        {orbits.map((p) => (
          <div
            key={`orbit-${p.id}`}
            className="absolute rounded-full border border-gray-800"
            style={{
              width: p.orbitRadius * 2,
              height: p.orbitRadius * 2,
            }}
          />
        ))}
      </div>

      {/* Sun */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div
          className="rounded-full"
          style={{
            width: sunSize,
            height: sunSize,
            backgroundColor: system.color,
            boxShadow: `0 0 ${sunSize * 0.6}px ${system.color}88, 0 0 ${sunSize * 1.2}px ${system.color}44`,
          }}
        />
      </div>

      {/* Planets */}
      <div className="absolute top-1/2 left-1/2">
        {orbits.map((p) => (
          <div
            key={p.id}
            className="absolute"
            style={{
              width: p.orbitRadius * 2,
              height: p.orbitRadius * 2,
              marginLeft: -p.orbitRadius,
              marginTop: -p.orbitRadius,
              animation: `ss-orbit ${p.speed}s linear infinite`,
              animationDelay: `${p.delay}s`,
            }}
          >
            <div
              className="absolute rounded-full cursor-pointer shadow-sm"
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                top: 0,
                left: '50%',
                marginLeft: -p.size / 2,
                boxShadow: `0 0 ${Math.max(3, p.size * 0.3)}px ${p.color}66`,
              }}
              onClick={() => state.selectPlanet(p.id)}
            >
              {/* Planet name label */}
              <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] text-gray-400 opacity-70 hover:opacity-100">
                {p.name}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
