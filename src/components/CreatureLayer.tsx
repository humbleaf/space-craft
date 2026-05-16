'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Creature, CreatureTerritory } from '@/lib/types';
import { CREATURE_CATALOG, CreatureTypeDef } from '@/lib/creatures';
import { HYBRID_CATALOG } from '@/lib/hybrids';
import { getCreaturePortrait } from '@/lib/hybrid-creature-icon';

interface Props {
  creatures: Creature[];
  territories: CreatureTerritory[];
  gridMap: (0|1|2|3)[][] | undefined;
  exploredMap?: boolean[][] | undefined;
  zoom: number;
  camera: { x: number; y: number };
  onSelect: (creature: Creature) => void;
}

function isLand(map: (0|1|2|3)[][], x: number, y: number): boolean {
  const SIZE = map.length;
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return false;
  return map[y][x] !== 0;
}

function findTerritory(territories: CreatureTerritory[], x: number, y: number): CreatureTerritory | null {
  for (const t of territories) {
    if (x >= t.minX && x <= t.maxX && y >= t.minY && y <= t.maxY) return t;
  }
  return null;
}

export default function CreatureLayer({ creatures, territories, gridMap, exploredMap, zoom, camera, onSelect }: Props) {
  const [positions, setPositions] = useState<Map<string, { x: number; y: number }>>(() => {
    const m = new Map<string, { x: number; y: number }>();
    for (const c of creatures) m.set(c.id, { x: c.x, y: c.y });
    return m;
  });

  const timersRef = useRef<Map<string, number>>(new Map());
  const creaturesRef = useRef<Creature[]>(creatures);
  creaturesRef.current = creatures;

  // Initialize/update positions when planet changes
  useEffect(() => {
    const m = new Map<string, { x: number; y: number }>();
    for (const c of creatures) m.set(c.id, { x: c.x, y: c.y });
    setPositions(m);
    timersRef.current.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creatures.map(c => c.id + ',' + c.x + ',' + c.y).join('|')]);

  // Movement animation loop — reads creatures via ref so effect doesn't restart on every store update
  useEffect(() => {
    if (!gridMap || creatures.length === 0) return;

    const typeMap = new Map<string, CreatureTypeDef>();
    for (const t of CREATURE_CATALOG) typeMap.set(t.id, t);
    for (const t of HYBRID_CATALOG) typeMap.set(t.id, t);

    const interval = setInterval(() => {
      setPositions(prev => {
        const next = new Map(prev);
        for (const creature of creaturesRef.current) {
          const pos = next.get(creature.id);
          if (!pos) continue;

          const typeDef = typeMap.get(creature.typeId);
          const creatureSize = creature.size || 1;

          let timer = timersRef.current.get(creature.id) || 0;
          timer += 1;
          const baseInterval = 2 + Math.floor(Math.random() * 9);
          const intervalSeconds = baseInterval * creatureSize;
          if (timer < intervalSeconds) {
            timersRef.current.set(creature.id, timer);
            continue;
          }
          timersRef.current.set(creature.id, 0);

          const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
          const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
          const nx = pos.x + dx;
          const ny = pos.y + dy;

          if (!isLand(gridMap, nx, ny)) continue;

          const roamFree =
            creature.territoryId.startsWith('lab-release-') ||
            creature.territoryId.startsWith('lab-deploy-') ||
            creature.territoryId.startsWith('free-');

          if (typeDef?.hasTerritory && !roamFree) {
            const t = findTerritory(territories, nx, ny);
            if (!t || t.typeId !== creature.typeId) continue;
          }

          next.set(creature.id, { x: nx, y: ny });
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridMap, territories]);

  // Build lookup for type defs
  const typeMap = useMemo(() => {
    const m = new Map<string, CreatureTypeDef>();
    for (const t of CREATURE_CATALOG) m.set(t.id, t);
    for (const t of HYBRID_CATALOG) m.set(t.id, t);
    return m;
  }, []);

  // Click handler for creatures
  const handleCreatureClick = useCallback((e: React.MouseEvent, creature: Creature) => {
    e.stopPropagation();
    onSelect(creature);
  }, [onSelect]);

  if (creatures.length === 0) return null;

  return (
    <>
      <style>{
        `@keyframes creatureBreathe {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-2px); }
        }`
      }</style>
      {creatures.map((creature) => {
        const pos = positions.get(creature.id);
        if (!pos) return null;

        // Fog-of-war check: creature and all tiles under it must be explored
        if (exploredMap) {
          const sz = creature.size || 1;
          let allExplored = true;
          for (let dy = 0; dy < sz; dy++) {
            for (let dx = 0; dx < sz; dx++) {
              const ex = pos.x + dx;
              const ey = pos.y + dy;
              if (ex >= 0 && ex < 128 && ey >= 0 && ey < 128) {
                if (!exploredMap[ey][ex]) { allExplored = false; break; }
              }
            }
            if (!allExplored) break;
          }
          if (!allExplored) return null;
        }

        const typeDef = typeMap.get(creature.typeId);
        const creatureSize = creature.size || 1;
        const { svg: portraitSvg, glowColor } = getCreaturePortrait(creature, typeDef ?? null);

        // Position in map pixels (scrolled by container)
        const baseSize = 24 * zoom;
        const displaySize = baseSize * creatureSize;
        const left = pos.x * baseSize;
        const top = pos.y * baseSize;

        // Add a small padding inset so creatures don't fully fill their cells
        const padding = displaySize * 0.05;

        return (
          <div
            key={creature.id}
            onMouseDown={(e) => e.stopPropagation()}
            onMouseUp={(e) => {
              e.stopPropagation();
              handleCreatureClick(e, creature);
            }}
            className="absolute cursor-pointer hover:brightness-125 transition"
            style={{
              left: left + padding,
              top: top + padding,
              width: displaySize - padding * 2,
              height: displaySize - padding * 2,
              zIndex: 10 + creatureSize, // larger creatures on top
              filter: `drop-shadow(0 0 ${3 * zoom * creatureSize}px ${glowColor})`,
              animation: 'creatureBreathe 2s ease-in-out infinite',
            }}
            title={creature.name}
          >
            <div
              dangerouslySetInnerHTML={{ __html: portraitSvg }}
              style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
            />
          </div>
        );
      })}
    </>
  );
}
