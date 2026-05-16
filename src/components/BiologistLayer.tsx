'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Biologist, Creature } from '@/lib/types';

interface Props {
  biologists: Biologist[];
  creatures: Creature[];
  gridMap: (0|1|2|3)[][] | undefined;
  zoom: number;
  onSelect?: (biologist: Biologist) => void;
  onRevealFog?: (x: number, y: number) => void;
  onDiscoverCreature?: (creatureId: string, biologistId: string) => void;
  onStudyProgress?: (biologistId: string, creatureId: string, progress: number) => void;
  onStudyBegin?: (biologistId: string, creatureId: string) => void;
  onStudyComplete?: (biologistId: string, creatureId: string) => void;
  onRequestStudy?: (creatureId: string) => void; // called from creature dialog → planet view
}

function isLand(map: (0|1|2|3)[][], x: number, y: number): boolean {
  const SIZE = map.length;
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return false;
  return map[y][x] !== 0;
}

function findPath(
  gridMap: (0|1|2|3)[][],
  startX: number, startY: number,
  targetX: number, targetY: number
): { x: number; y: number }[] | null {
  const SIZE = gridMap.length;
  if (startX === targetX && startY === targetY) return [];

  const visited = new Set<string>();
  const queue: { x: number; y: number; path: { x: number; y: number }[] }[] = [
    { x: startX, y: startY, path: [] }
  ];
  visited.add(`${startX},${startY}`);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];

    for (const [dx, dy] of dirs) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
      if (!isLand(gridMap, nx, ny)) continue;
      if (visited.has(`${nx},${ny}`)) continue;

      const newPath = [...current.path, { x: nx, y: ny }];
      if (nx === targetX && ny === targetY) {
        return newPath;
      }
      visited.add(`${nx},${ny}`);
      queue.push({ x: nx, y: ny, path: newPath });
    }
  }
  return null;
}

export default function BiologistLayer({
  biologists,
  creatures,
  gridMap,
  zoom,
  onSelect,
  onRevealFog,
  onDiscoverCreature,
  onStudyProgress,
  onStudyComplete,
  onStudyBegin,
}: Props) {
  const [positions, setPositions] = useState<Map<string, { x: number; y: number }>>(() => {
    const m = new Map<string, { x: number; y: number }>();
    for (const b of biologists) m.set(b.id, { x: b.x, y: b.y });
    return m;
  });

  const timersRef = useRef<Map<string, number>>(new Map());
  const studyTimersRef = useRef<Map<string, number>>(new Map());
  const biologistsRef = useRef<Biologist[]>(biologists);
  biologistsRef.current = biologists;
  const creaturesRef = useRef<Creature[]>(creatures);
  creaturesRef.current = creatures;

  // Sync positions when biologists array changes
  useEffect(() => {
    const m = new Map<string, { x: number; y: number }>();
    for (const b of biologists) m.set(b.id, { x: b.x, y: b.y });
    setPositions(m);
    timersRef.current.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [biologists.map(b => b.id + ',' + b.x + ',' + b.y).join('|')]);

  // Real-time wandering / pathing / studying loop
  useEffect(() => {
    if (!gridMap) return;

    const interval = setInterval(() => {
      setPositions(prev => {
        const next = new Map(prev);

        for (const bio of biologistsRef.current) {
          const pos = next.get(bio.id);
          if (!pos) continue;

          // ── FOLLOWING / STUDYING: path toward creature ──
          if ((bio.status === 'following' || bio.status === 'studying') && bio.followTarget) {
            const targetCreature = creaturesRef.current.find(c => c.id === bio.followTarget);
            if (!targetCreature) continue;

            const tx = targetCreature.x;
            const ty = targetCreature.y;

            // If adjacent or on same cell, we're "there" — start/finish studying
            const dist = Math.abs(pos.x - tx) + Math.abs(pos.y - ty);

            if (dist <= 1) {
              // Close enough — accumulate study time
              let studyTimer = studyTimersRef.current.get(bio.id) || 0;
              studyTimer += 1;
              studyTimersRef.current.set(bio.id, studyTimer);

              // Study takes 5 seconds (5 ticks at 1s interval)
              const progress = Math.min(100, (studyTimer / 5) * 100);
              if (studyTimer === 1) {
                queueMicrotask(() => onStudyBegin?.(bio.id, bio.followTarget!));
              }
              queueMicrotask(() => onStudyProgress?.(bio.id, bio.followTarget!, progress));

              if (studyTimer >= 5) {
                studyTimersRef.current.delete(bio.id);
                queueMicrotask(() => onStudyComplete?.(bio.id, bio.followTarget!));
              }
              continue;
            }

            studyTimersRef.current.delete(bio.id);

            // Not close enough — move one step toward target (using cached path or recalc)
            const path = bio.path && bio.pathIndex !== undefined && bio.path.length > bio.pathIndex
              ? bio.path.slice(bio.pathIndex)
              : findPath(gridMap, pos.x, pos.y, tx, ty);

            if (!path || path.length === 0) continue;

            // Recalculate path every 3 steps to handle creature movement
            const effectivePath = (bio.pathIndex !== undefined && bio.pathIndex % 3 !== 0 && path.length > 0)
              ? path
              : findPath(gridMap, pos.x, pos.y, tx, ty) || path;

            const step = effectivePath[0];
            if (step && isLand(gridMap, step.x, step.y)) {
              next.set(bio.id, { x: step.x, y: step.y });
              queueMicrotask(() => onRevealFog?.(step.x, step.y));
            }
            continue;
          }

          studyTimersRef.current.delete(bio.id);

          // ── COLLECTING / IDLE: random wander with discovery chance ──
          if (bio.status !== 'collecting' && bio.status !== 'idle') continue;

          let timer = timersRef.current.get(bio.id) || 0;
          timer += 1;
          const intervalSeconds = Math.max(1, 3 - bio.level * 0.3);
          if (timer < intervalSeconds) {
            timersRef.current.set(bio.id, timer);
            continue;
          }
          timersRef.current.set(bio.id, 0);

          const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
          const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
          const nx = pos.x + dx;
          const ny = pos.y + dy;

          if (!isLand(gridMap, nx, ny)) continue;
          next.set(bio.id, { x: nx, y: ny });
          queueMicrotask(() => onRevealFog?.(nx, ny));

          // Random discovery chance when collecting (5% per move)
          if (bio.status === 'collecting' && onDiscoverCreature) {
            // Check if there's an unexplored creature nearby
            const nearby = creaturesRef.current.filter(c => {
              const cd = Math.abs(c.x - nx) + Math.abs(c.y - ny);
              return cd <= 2 && !c.studied;
            });
            if (nearby.length > 0 && Math.random() < 0.05) {
              const discovered = nearby[Math.floor(Math.random() * nearby.length)];
              queueMicrotask(() => onDiscoverCreature(discovered.id, bio.id));
            }
          }
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridMap]);

  const handleClick = useCallback((e: React.MouseEvent, bio: Biologist) => {
    e.stopPropagation();
    onSelect?.(bio);
  }, [onSelect]);

  if (biologists.length === 0) return null;

  const gridPx = 24 * zoom;

  const getStatusColor = (status: Biologist['status']) => {
    switch (status) {
      case 'collecting': return '#22c55e';
      case 'studying': return '#a855f7';
      case 'following': return '#f59e0b';
      case 'walking': return '#94a3b8';
      default: return '#3b82f6';
    }
  };

  return (
    <>
      {biologists.map((bio) => {
        const pos = positions.get(bio.id);
        if (!pos) return null;

        const left = pos.x * gridPx;
        const top = pos.y * gridPx;
        const size = gridPx * 0.7;
        const offset = (gridPx - size) / 2;
        const color = getStatusColor(bio.status);

        return (
          <div
            key={bio.id}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => {
              e.stopPropagation();
              handleClick(e, bio);
            }}
            className="absolute cursor-pointer hover:brightness-125 transition"
            style={{
              left: left + offset,
              top: top + offset,
              width: size,
              height: size,
              zIndex: 20,
            }}
            title={`${bio.name} — ${bio.status}${bio.followTarget ? ' → ' + bio.followTarget.slice(-6) : ''}`}
          >
            <div
              className="w-full h-full rounded-full flex items-center justify-center"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 ${4 * zoom}px ${color}`,
                border: `2px solid ${color}`,
              }}
            >
              <span className="text-xs" style={{ fontSize: `${10 * zoom}px` }}>
                {bio.status === 'studying' ? '🔬' : bio.status === 'following' ? '🎯' : '🧑‍🔬'}
              </span>
            </div>
            {(bio.status === 'collecting' || bio.status === 'studying' || bio.status === 'following') && (
              <div
                className="absolute inset-0 rounded-full border-2"
                style={{
                  borderColor: bio.status === 'studying' ? '#a855f7' : bio.status === 'following' ? '#f59e0b' : '#22c55e',
                  animation: 'bioPulse 1.5s ease-in-out infinite',
                  opacity: 0.5,
                }}
              />
            )}
            {/* Study progress ring */}
            {bio.status === 'studying' && typeof bio.studyTimer === 'number' && bio.studyTimer > 0 && (
              <div className="absolute -inset-1 rounded-full border-2 border-purple-400/30"
                style={{
                  background: `conic-gradient(#a855f7 ${bio.studyTimer}%, transparent ${bio.studyTimer}%)`,
                  maskImage: 'radial-gradient(transparent 60%, black 61%)',
                  WebkitMaskImage: 'radial-gradient(transparent 60%, black 61%)',
                }}
              />
            )}
          </div>
        );
      })}
      <style>{`
        @keyframes bioPulse {
          0%, 100% { transform: scale(1); opacity: 0.5; }
          50% { transform: scale(1.4); opacity: 0; }
        }
      `}</style>
    </>
  );
}
