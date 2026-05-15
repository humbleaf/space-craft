'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/lib/store';
import { getPilotForwardSpeed } from '@/lib/pilot-physics';
import { usePilotRefs } from './pilot/pilot-context';

export default function PilotHUD() {
  const { refs } = usePilotRefs();
  const [throttle, setThrottle] = useState(0);
  const [displaySpeed, setDisplaySpeed] = useState(0);
  const [target, setTarget] = useState(refs.current.targetInfo);
  const [canMine, setCanMine] = useState(false);
  const [mining, setMining] = useState(false);
  const ship = useGameStore((s) => s.ships.find((sh) => sh.id === s.pilotedShipId));

  useEffect(() => {
    let frame = 0;
    let last = 0;
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick);
      if (t - last < 50) return;
      last = t;
      const { physics } = refs.current;
      setThrottle(physics.throttle);
      setDisplaySpeed(getPilotForwardSpeed(physics));
      setTarget(
        refs.current.targetInfo ? { ...refs.current.targetInfo } : null
      );
      setCanMine(refs.current.miningCandidate !== null);
      setMining(refs.current.mining?.active === true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [refs]);

  const hpPct = ship ? (ship.hp / ship.maxHp) * 100 : 100;
  const shPct = ship ? (ship.shields / ship.maxShields) * 100 : 100;
  return (
    <div className="absolute inset-0 pointer-events-none z-20" data-testid="pilot-hud">
      <div className="absolute left-4 top-1/2 -translate-y-1/2 w-3 h-40 bg-gray-900/80 border border-cyan-900/50 rounded overflow-hidden">
        <div
          className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-cyan-600 to-cyan-300"
          style={{ height: `${throttle * 100}%` }}
        />
      </div>
      <div className="absolute top-14 left-1/2 -translate-x-1/2 text-center">
        <div className="text-[10px] text-gray-500 tracking-widest">FORWARD SPEED</div>
        <div className="text-2xl font-mono text-cyan-300 tabular-nums">
          {displaySpeed.toFixed(1)}
          <span className="text-xs text-gray-500 ml-1">u/s</span>
        </div>
      </div>
      {target && (
        <div
          className={`absolute bottom-24 left-1/2 -translate-x-1/2 px-4 py-2 bg-black/70 rounded text-center min-w-[180px] ${
            mining ? 'border border-green-700/60' : 'border border-cyan-800/50'
          }`}
        >
          <div className="text-[10px] text-gray-500 uppercase">{target.type}</div>
          <div
            className={`text-sm font-bold ${mining ? 'text-green-300' : 'text-cyan-200'}`}
          >
            {target.name}
          </div>
          <div
            className={`text-xs font-mono tabular-nums ${
              mining ? 'text-green-400/90' : 'text-gray-400'
            }`}
          >
            {target.distance.toFixed(1)} units
          </div>
          {canMine && !mining && target.type === 'asteroid' && (
            <div className="mt-2 text-xs text-amber-300 font-semibold tracking-wide">
              Press M to mine
            </div>
          )}
          {mining && (
            <div className="mt-2 text-xs text-green-400/90">Press M to stop</div>
          )}
        </div>
      )}
      <div className="absolute bottom-8 left-4 w-40 space-y-1">
        <div className="text-[10px] text-red-400">HULL {Math.round(hpPct)}%</div>
        <div className="h-1.5 bg-gray-900 rounded overflow-hidden border border-red-900/40">
          <div className="h-full bg-red-500" style={{ width: `${hpPct}%` }} />
        </div>
        <div className="text-[10px] text-cyan-400">SHIELDS {Math.round(shPct)}%</div>
        <div className="h-1.5 bg-gray-900 rounded overflow-hidden border border-cyan-900/40">
          <div className="h-full bg-cyan-500" style={{ width: `${shPct}%` }} />
        </div>
      </div>
      <div className="absolute top-4 right-4 text-right text-[10px] text-gray-500 space-y-0.5">
        <div>Click — set waypoint</div>
        <div>E/C — throttle · W/S — pitch + climb/dive · A/D — yaw + strafe · Q — roll · Space — boost · Z — brake</div>
        <div>Drag — orbit view (hold until WASD) · Scroll — zoom · M — mine asteroid</div>
        <div>Esc — menu · Right-click — clear waypoint</div>
      </div>
      <div className="absolute top-4 left-4 text-xs text-gray-500">Esc — Exit to Galaxy</div>
    </div>
  );
}
