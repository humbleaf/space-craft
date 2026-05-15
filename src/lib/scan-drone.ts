import { Planet, ScanDrone } from './types';

const MAP_SIZE = 128;

/** Create an all-unexplored fog-of-war grid */
export function createExploredMap(): boolean[][] {
  return Array.from({ length: MAP_SIZE }, () => Array(MAP_SIZE).fill(false));
}

/** Create a scan drone positioned at colony base, default range 5 cells */
export function createScanDrone(startX: number, startY: number): ScanDrone {
  return {
    x: startX,
    y: startY,
    pathStep: 0,
    cycleCount: 0,
    range: 5,
    active: true,
  };
}

/** Reveal cells around a point within radius (clamped to map bounds) */
export function revealAround(
  exploredMap: boolean[][],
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
      }
    }
  }
}

/** Generate a spiral path starting from the base, expanding outward */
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

/** Advance the drone one step along its spiral and reveal around its new position */
export function advanceScanDrone(planet: Planet): boolean {
  if (!planet.scanDrone || !planet.exploredMap) return false;
  const drone = planet.scanDrone;
  if (!drone.active) return false;

  const startX = planet.buildings[0]?.x || Math.floor(MAP_SIZE / 2);
  const startY = planet.buildings[0]?.y || Math.floor(MAP_SIZE / 2);

  if (drone.pathStep === 0 && (drone.x !== startX || drone.y !== startY)) {
    drone.x = startX;
    drone.y = startY;
  }

  const spiral = generateSpiralPath(startX, startY);

  drone.pathStep++;
  if (drone.pathStep >= spiral.length) {
    drone.pathStep = 0;
    drone.cycleCount++;
  }

  const nextPos = spiral[drone.pathStep];
  drone.x = nextPos.x;
  drone.y = nextPos.y;

  revealAround(planet.exploredMap, drone.x, drone.y, drone.range);

  return true;
}
