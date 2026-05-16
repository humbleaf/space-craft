import { Planet, ScanDrone } from './types';

const MAP_SIZE = 128;
const FOG_REVEAL_RATE = 0.15; // progress per tick toward full reveal

/** Create an all-unexplored fog-of-war grid */
export function createExploredMap(): boolean[][] {
  return Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(false));
}

/** Create a gradual fog reveal progress grid (0 = hidden, 1 = fully visible) */
export function createFogProgress(): number[][] {
  return Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(0));
}

/** Advance fog reveal by dt seconds. Returns new fogProgress and which cells just became fully explored. */
export function tickFogReveal(
  fogProgress: number[][],
  exploredMap: boolean[][],
  dt: number
): { fogProgress: number[][]; newlyExplored: { x: number; y: number }[] } {
  const newlyExplored: { x: number; y: number }[] = [];
  const newProgress = fogProgress.map((row, y) =>
    row.map((val, x) => {
      if (exploredMap[y][x] && val < 1) {
        const next = Math.min(1, val + FOG_REVEAL_RATE * dt);
        if (val < 1 && next >= 1) {
          newlyExplored.push({ x, y });
        }
        return next;
      }
      return val;
    })
  );
  return { fogProgress: newProgress, newlyExplored };
}

/** Generate a snake (serpentine) scan path that covers only land cells.
 *  Starts at the colony base, sweeps row by row (or column by column),
 *  skipping water tiles. This is far more efficient than a spiral over
 *  the whole 128x128 grid because it never wastes turns on water. */
export function generateLandScanPath(
  startX: number,
  startY: number,
  gridMap: (0 | 1 | 2 | 3)[][]
): { x: number; y: number }[] {
  const path: { x: number; y: number }[] = [];
  const visited = new Set<string>();

  // Collect all land cells
  const landCells: { x: number; y: number }[] = [];
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const terrain = gridMap[y]?.[x] ?? 0;
      if (terrain !== 0) {
        landCells.push({ x, y });
      }
    }
  }

  // Start from the closest land cell to the colony base
  let current = { x: startX, y: startY };
  // If start itself is water, snap to nearest land
  if ((gridMap[startY]?.[startX] ?? 0) === 0) {
    let best = landCells[0];
    let bestDist = Infinity;
    for (const c of landCells) {
      const d = (c.x - startX) ** 2 + (c.y - startY) ** 2;
      if (d < bestDist) {
        bestDist = d;
        best = c;
      }
    }
    current = best;
  }

  // Greedy nearest-neighbor snake: at each step, pick the closest
  // unvisited land cell. This creates a continuous route across
  // continents without hopping randomly across oceans.
  const remaining = new Set(landCells.map((c) => `${c.x},${c.y}`));
  remaining.delete(`${current.x},${current.y}`);
  path.push({ ...current });

  while (remaining.size > 0) {
    let best: { x: number; y: number } | null = null;
    let bestDist = Infinity;

    // Look in a growing ring around current position to find nearest land
    // Cap search radius to avoid O(n^2) on huge maps
    for (let r = 1; r <= MAP_SIZE && best === null; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = current.x + dx;
          const ny = current.y + dy;
          if (nx < 0 || nx >= MAP_SIZE || ny < 0 || ny >= MAP_SIZE) continue;
          const key = `${nx},${ny}`;
          if (!remaining.has(key)) continue;
          const d = dx * dx + dy * dy;
          if (d < bestDist) {
            bestDist = d;
            best = { x: nx, y: ny };
          }
        }
      }
    }

    if (!best) break;
    current = best;
    remaining.delete(`${current.x},${current.y}`);
    path.push({ ...current });
  }

  return path;
}

/** Create a scan drone positioned at colony base.
 *  If gridMap is provided, precomputes a continent-aware land scan path. */
export function createScanDrone(
  startX: number,
  startY: number,
  gridMap?: (0 | 1 | 2 | 3)[][]
): ScanDrone {
  const drone: ScanDrone = {
    x: startX,
    y: startY,
    pathStep: 0,
    cycleCount: 0,
    range: 5,
    active: true,
  };
  if (gridMap) {
    drone.path = generateLandScanPath(startX, startY, gridMap);
  }
  return drone;
}

/** Reveal cells around a point within radius (clamped to map bounds) — also updates fogProgress for gradual reveal */
export function revealAround(
  exploredMap: boolean[][],
  fogProgress: number[][],
  cx: number,
  cy: number,
  radius: number
): void {
  const r = Math.floor(radius);
  const minX = Math.max(0, cx - r);
  const maxX = Math.min(MAP_SIZE - 1, cx + r);
  const minY = Math.max(0, cy - r);
  const maxY = Math.min(MAP_SIZE - 1, cy + r);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d2 <= radius * radius) {
        exploredMap[y][x] = true;
        // Gradual reveal: each tick near this cell increments progress
        const current = fogProgress[y][x];
        if (current < 1) {
          fogProgress[y][x] = Math.min(1, current + FOG_REVEAL_RATE);
        }
      }
    }
  }
}

/** Generate a spiral path starting from the base, expanding outward.
 *  Legacy fallback when no gridMap is available. */
export function generateSpiralPath(startX: number, startY: number): { x: number; y: number }[] {
  const path: { x: number; y: number }[] = [];
  let x = startX;
  let y = startY;
  path.push({ x, y });

  let dx = 1;
  let dy = 0;
  let segmentLen = 1;
  let segmentPassed = 0;

  for (let i = 0; i < MAP_SIZE * MAP_SIZE; i++) {
    x += dx;
    y += dy;
    if (x < 0 || x >= MAP_SIZE || y < 0 || y >= MAP_SIZE) break;
    path.push({ x, y });

    segmentPassed++;
    if (segmentPassed === segmentLen) {
      segmentPassed = 0;
      const tmp = dx;
      dx = -dy;
      dy = tmp;
      if (dy === 0) segmentLen++;
    }
  }

  return path;
}

/** If the drone cannot step to any adjacent land cell (e.g. on water or land-locked pixel), hop to nearby land. */
function findNearbyLandCell(
  gridMap: (0 | 1 | 2 | 3)[][],
  sx: number,
  sy: number,
  maxRing = 24
): { x: number; y: number } | null {
  for (let r = 1; r <= maxRing; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = sx + dx;
        const ny = sy + dy;
        if (nx < 0 || nx >= MAP_SIZE || ny < 0 || ny >= MAP_SIZE) continue;
        if (gridMap[ny][nx] !== 0) return { x: nx, y: ny };
      }
    }
  }
  return null;
}

/** Compute the next scan-drone step using creature-like random walk on land tiles.
 *  Picks a random N/S/E/W land neighbor each tick. If blocked, stays put.
 *  If no gridMap is available, falls back to the spiral path. */
export function getNextScanDroneStepRandom(
  planet: Planet,
  droneIndex: number = 0
): { scanDrone: ScanDrone; exploredMap: boolean[][]; fogProgress: number[][] } | null {
  // Support both single drone and multiple drones array
  const drone = (planet.scanDrones && planet.scanDrones[droneIndex]) || planet.scanDrone;
  if (!drone || !planet.exploredMap || !drone.active) return null;

  const gridMap = planet.gridMap;
  if (!gridMap) {
    // Fallback to path-based spiral if no terrain data
    const result = getNextScanDroneStep(planet, droneIndex);
    if (!result) return null;
    return { ...result, fogProgress: planet.fogProgress || createFogProgress() };
  }

  const dirs = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
  ] as const;

  const candidates: { x: number; y: number }[] = [];
  for (const [dx, dy] of dirs) {
    const nx = drone.x + dx;
    const ny = drone.y + dy;
    if (nx < 0 || nx >= MAP_SIZE || ny < 0 || ny >= MAP_SIZE) continue;
    if (gridMap[ny][nx] !== 0) candidates.push({ x: nx, y: ny });
  }

  // Prefer candidates that expand unexplored fog — bias toward unseen tiles
  const exploredMap = planet.exploredMap;
  const scored = candidates.map((c) => {
    let unseen = 0;
    const r = Math.floor(drone.range);
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        const ex = c.x + dx;
        const ey = c.y + dy;
        if (ex < 0 || ex >= MAP_SIZE || ey < 0 || ey >= MAP_SIZE) continue;
        if (!exploredMap[ey][ex]) unseen++;
      }
    }
    return { ...c, unseen };
  });

  let x = drone.x;
  let y = drone.y;
  if (scored.length > 0) {
    // 70% bias toward unseen tiles, 30% pure random (like creatures)
    const roll = Math.random();
    if (roll < 0.7) {
      scored.sort((a, b) => b.unseen - a.unseen);
      const top = scored.filter((s) => s.unseen === scored[0].unseen);
      const pick = top[Math.floor(Math.random() * top.length)];
      x = pick.x;
      y = pick.y;
    } else {
      const pick = scored[Math.floor(Math.random() * scored.length)];
      x = pick.x;
      y = pick.y;
    }
  } else {
    // No orthogonal N/S/E/W land step (drone on water, or isolated cell): jump toward traversable land.
    const hop = findNearbyLandCell(gridMap, drone.x, drone.y);
    if (hop) {
      x = hop.x;
      y = hop.y;
    }
  }

  const newExploredMap = planet.exploredMap.map((row) => [...row]);
  const newFogProgress = planet.fogProgress
    ? planet.fogProgress.map((row) => [...row])
    : createFogProgress();
  revealAround(newExploredMap, newFogProgress, x, y, drone.range);

  return {
    scanDrone: { ...drone, x, y, pathStep: 0, cycleCount: 0 },
    exploredMap: newExploredMap,
    fogProgress: newFogProgress,
  };
}

/** Compute the next scan-drone step immutably (path-based spiral).
 *  Returns new scanDrone and exploredMap so the caller can patch state. */
export function getNextScanDroneStep(
  planet: Planet,
  droneIndex: number = 0
): { scanDrone: ScanDrone; exploredMap: boolean[][]; fogProgress: number[][] } | null {
  const drone = (planet.scanDrones && planet.scanDrones[droneIndex]) || planet.scanDrone;
  if (!drone || !planet.exploredMap || !drone.active) return null;

  const startX = planet.buildings[0]?.x || Math.floor(MAP_SIZE / 2);
  const startY = planet.buildings[0]?.y || Math.floor(MAP_SIZE / 2);

  // Lazy-init path if missing
  let path = drone.path;
  if (!path || path.length === 0) {
    if (planet.gridMap) {
      path = generateLandScanPath(startX, startY, planet.gridMap);
    } else {
      path = generateSpiralPath(startX, startY);
    }
  }

  let pathStep = drone.pathStep + 1;
  let x = drone.x;
  let y = drone.y;
  let cycleCount = drone.cycleCount;

  if (pathStep >= path.length) {
    pathStep = 0;
    cycleCount++;
    x = startX;
    y = startY;
  } else {
    x = path[pathStep].x;
    y = path[pathStep].y;
  }

  const exploredMap = planet.exploredMap.map((row) => [...row]);
  const fogProgress = planet.fogProgress
    ? planet.fogProgress.map((row) => [...row])
    : createFogProgress();
  revealAround(exploredMap, fogProgress, x, y, drone.range);

  return {
    scanDrone: { ...drone, x, y, pathStep, cycleCount, path },
    exploredMap,
    fogProgress,
  };
}

/** Legacy turn-based advance — mutates planet in place.
 *  Kept for compatibility; real-time UI now uses getNextScanDroneStep. */
export function advanceScanDrone(planet: Planet): boolean {
  if (!planet.scanDrone || !planet.exploredMap) return false;
  const drone = planet.scanDrone;
  if (!drone.active) return false;

  const startX = planet.buildings[0]?.x || Math.floor(MAP_SIZE / 2);
  const startY = planet.buildings[0]?.y || Math.floor(MAP_SIZE / 2);

  let path = drone.path;
  if (!path || path.length === 0) {
    if (planet.gridMap) {
      path = generateLandScanPath(startX, startY, planet.gridMap);
      drone.path = path;
    } else {
      path = generateSpiralPath(startX, startY);
      drone.path = path;
    }
  }

  if (drone.pathStep === 0) {
    drone.x = startX;
    drone.y = startY;
  }

  drone.pathStep++;
  if (drone.pathStep >= path.length) {
    drone.pathStep = 0;
    drone.cycleCount++;
    drone.x = startX;
    drone.y = startY;
    const fogProgress = planet.fogProgress || createFogProgress();
    revealAround(planet.exploredMap, fogProgress, drone.x, drone.y, drone.range);
    return true;
  }

  const nextPos = path[drone.pathStep];
  drone.x = nextPos.x;
  drone.y = nextPos.y;

  const fogProgress = planet.fogProgress || createFogProgress();
  revealAround(planet.exploredMap, fogProgress, drone.x, drone.y, drone.range);
  return true;
}
