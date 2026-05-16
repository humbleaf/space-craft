import { Creature, CreatureTerritory, Planet } from './types';
import type { HybridDeployEffect, HybridTag, HybridTier, HybridUnlocks } from './types';

// ── Creature Type Catalog (static, per game ─ not per planet) ──

export interface CreatureTypeDef {
  id: string;
  name: string;
  color: string;
  svg: string; // 24×24 pixel-art SVG (base unit, rendered at size*cell)
  preferredTerrain: (0 | 1 | 2 | 3)[]; // 0=water,1=grassland,2=desert,3=mountain
  description: string;
  aggression: number; // 0-100
  strength: number; // 1-50
  defense: number; // 1-50
  maxHealth: number; // 1-100
  speed: number; // tiles per second (roughly)
  size: number; // width/height in grid squares (1=1×1, 2=2×2, etc.)
  hasTerritory: boolean; // if false, roams any land on the planet
  tags: HybridTag[];
  tier: HybridTier;
  isHybrid?: boolean;
  parentTypeIds?: [string, string];
  deployEffect?: HybridDeployEffect;
  unlocks?: HybridUnlocks;
}

export const CREATURE_CATALOG: CreatureTypeDef[] = [
  {
    id: 'grox-beetle',
    name: 'Grox Beetle',
    color: '#4ade80',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="8" width="4" height="8" fill="#22c55e"/><rect x="8" y="6" width="2" height="2" fill="#16a34a"/><rect x="14" y="6" width="2" height="2" fill="#16a34a"/><rect x="7" y="10" width="3" height="2" fill="#4ade80"/><rect x="14" y="10" width="3" height="2" fill="#4ade80"/><rect x="10" y="16" width="4" height="2" fill="#15803d"/><rect x="8" y="16" width="2" height="1" fill="#15803d"/><rect x="14" y="16" width="2" height="1" fill="#15803d"/></svg>`,
    preferredTerrain: [1],
    description: 'A skittering insectoid that burrows through loamy grassland soil. Relatively harmless unless provoked.',
    aggression: 15, strength: 4, defense: 6, maxHealth: 18, speed: 1.5, size: 1, hasTerritory: true,
    tags: ['burrower', 'pack', 'fungal'],
    tier: 1,
  },
  {
    id: 'sand-wyrm',
    name: 'Sand Wyrm',
    color: '#d4a574',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="11" width="16" height="3" fill="#c2a060"/><rect x="6" y="10" width="2" height="1" fill="#a08050"/><rect x="16" y="10" width="2" height="1" fill="#a08050"/><rect x="8" y="14" width="2" height="1" fill="#a08050"/><rect x="14" y="14" width="2" height="1" fill="#a08050"/><rect x="18" y="12" width="3" height="1" fill="#e8c880"/><rect x="3" y="12" width="2" height="1" fill="#e8c880"/></svg>`,
    preferredTerrain: [2],
    description: 'A flat-bodied annelid that swims just beneath the surface of dune seas. Surprisingly fast.',
    aggression: 30, strength: 12, defense: 4, maxHealth: 24, speed: 2, size: 1, hasTerritory: true,
    tags: ['burrower', 'thermal', 'mimic'],
    tier: 1,
  },
  {
    id: 'crystal-mite',
    name: 'Crystal Mite',
    color: '#a5f3fc',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="5" width="2" height="4" fill="#67e8f9"/><rect x="9" y="9" width="6" height="6" fill="#22d3ee"/><rect x="10" y="10" width="2" height="2" fill="#0891b2"/><rect x="13" y="10" width="2" height="2" fill="#0891b2"/><rect x="8" y="11" width="2" height="2" fill="#cffafe"/><rect x="14" y="11" width="2" height="2" fill="#cffafe"/><rect x="11" y="15" width="2" height="4" fill="#67e8f9"/></svg>`,
    preferredTerrain: [3],
    description: 'A silicon-based organism that grows mineral carapaces from dissolved minerals in mountain springs.',
    aggression: 10, strength: 3, defense: 15, maxHealth: 30, speed: 0.8, size: 1, hasTerritory: true,
    tags: ['crystalline', 'silicate', 'burrower'],
    tier: 1,
  },
  {
    id: 'mire-leech',
    name: 'Mire Leech',
    color: '#a78bfa',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="6" width="4" height="12" rx="1" fill="#8b5cf6"/><rect x="11" y="8" width="2" height="2" fill="#6d28d9"/><rect x="11" y="12" width="2" height="2" fill="#6d28d9"/><rect x="8" y="9" width="2" height="6" fill="#a78bfa" rx="1"/><rect x="14" y="9" width="2" height="6" fill="#a78bfa" rx="1"/></svg>`,
    preferredTerrain: [1, 0],
    description: 'A spongy amphibian that thrives in marshy borderlands between water and grassland.',
    aggression: 25, strength: 8, defense: 5, maxHealth: 22, speed: 1.2, size: 1, hasTerritory: true,
    tags: ['aquatic', 'toxic', 'mimic'],
    tier: 1,
  },
  {
    id: 'ash-strider',
    name: 'Ash Strider',
    color: '#9ca3af',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="7" width="4" height="10" fill="#6b7280"/><rect x="9" y="5" width="1" height="4" fill="#4b5563"/><rect x="14" y="5" width="1" height="4" fill="#4b5563"/><rect x="8" y="12" width="2" height="3" fill="#9ca3af"/><rect x="14" y="12" width="2" height="3" fill="#9ca3af"/><rect x="10" y="17" width="1" height="2" fill="#374151"/><rect x="13" y="17" width="1" height="2" fill="#374151"/></svg>`,
    preferredTerrain: [2, 3],
    description: 'Tall, gaunt biped that wanders the wastes and high plateaus. Highly territorial.',
    aggression: 60, strength: 18, defense: 8, maxHealth: 35, speed: 1.8, size: 1, hasTerritory: true,
    tags: ['apex', 'thermal'],
    tier: 2,
  },
  {
    id: 'void-spider',
    name: 'Void Spider',
    color: '#1f2937',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="10" width="2" height="4" fill="#374151"/><rect x="10" y="11" width="4" height="2" fill="#4b5563"/><rect x="8" y="8" width="2" height="2" fill="#1f2937"/><rect x="14" y="8" width="2" height="2" fill="#1f2937"/><rect x="7" y="14" width="3" height="1" fill="#1f2937"/><rect x="14" y="14" width="3" height="1" fill="#1f2937"/><rect x="6" y="7" width="2" height="1" fill="#111827"/><rect x="16" y="7" width="2" height="1" fill="#111827"/></svg>`,
    preferredTerrain: [3, 2],
    description: 'A shadowy arachnid found in deep cave systems and radioactive crevasses. Ambush predator.',
    aggression: 75, strength: 22, defense: 6, maxHealth: 28, speed: 2.5, size: 1, hasTerritory: true,
    tags: ['apex', 'toxic', 'burrower'],
    tier: 2,
  },
  {
    id: 'plains-ram',
    name: 'Plains Ram',
    color: '#fca5a5',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="9" width="6" height="5" fill="#f87171"/><rect x="7" y="10" width="2" height="3" fill="#fca5a5"/><rect x="15" y="10" width="2" height="3" fill="#fca5a5"/><rect x="10" y="7" width="1" height="2" fill="#991b1b"/><rect x="13" y="7" width="1" height="2" fill="#991b1b"/><rect x="9" y="14" width="1" height="2" fill="#7f1d1d"/><rect x="14" y="14" width="1" height="2" fill="#7f1d1d"/></svg>`,
    preferredTerrain: [1, 2],
    description: 'A stocky ungulate with curled horns that charges when threatened. Valuable for xenobiology research.',
    aggression: 40, strength: 14, defense: 10, maxHealth: 32, speed: 2.2, size: 1, hasTerritory: true,
    tags: ['pack', 'apex'],
    tier: 1,
  },
  {
    id: 'deep-glider',
    name: 'Deep Glider',
    color: '#60a5fa',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="12" y="4" width="2" height="2" fill="#3b82f6"/><rect x="10" y="6" width="6" height="2" fill="#60a5fa"/><rect x="8" y="8" width="10" height="6" fill="#93c5fd" rx="1"/><rect x="10" y="10" width="2" height="2" fill="#1d4ed8"/><rect x="14" y="10" width="2" height="2" fill="#1d4ed8"/><rect x="11" y="14" width="4" height="3" fill="#2563eb"/></svg>`,
    preferredTerrain: [0, 1],
    description: 'An aquatic flyer that skims the surface of oceans and large lakes, feeding on plankton blooms.',
    aggression: 5, strength: 2, defense: 4, maxHealth: 15, speed: 3, size: 1, hasTerritory: true,
    tags: ['aquatic', 'aerial', 'photic'],
    tier: 1,
  },
  {
    id: 'boulder-behemoth',
    name: 'Boulder Behemoth',
    color: '#A0522D',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" fill="#5D4037" rx="3"/><rect x="5" y="5" width="5" height="5" fill="#795548"/><rect x="14" y="5" width="5" height="5" fill="#795548"/><rect x="7" y="12" width="10" height="4" fill="#8D6E63"/><rect x="10" y="16" width="4" height="5" fill="#6D4C41"/><rect x="4" y="14" width="3" height="2" fill="#A1887F"/><rect x="17" y="14" width="3" height="2" fill="#A1887F"/></svg>`,
    preferredTerrain: [1, 2, 3],
    description: 'A massive living fortress of sediment and stone that drifts across the landscape. Ancient and slow-moving, it crushes anything in its path.',
    aggression: 45, strength: 35, defense: 40, maxHealth: 100, speed: 0.2, size: 2, hasTerritory: false,
    tags: ['silicate', 'apex', 'crystalline'],
    tier: 2,
  },
  {
    id: 'spore-drifter',
    name: 'Spore Drifter',
    color: '#86efac',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="6" fill="#4ade80" opacity="0.7"/><circle cx="9" cy="9" r="2" fill="#fbbf24"/><circle cx="15" cy="14" r="2" fill="#fca5a5"/><circle cx="12" cy="18" r="2" fill="#a7f3d0"/><path d="M12 6 L14 4 L10 4 Z" fill="#22c55e"/></svg>`,
    preferredTerrain: [1, 2],
    description: 'Aerial spores that ride thermals across grasslands and dunes, rooting briefly to release fungal payloads.',
    aggression: 8, strength: 3, defense: 4, maxHealth: 12, speed: 1.8, size: 1, hasTerritory: true,
    tags: ['aerial', 'photic', 'fungal'],
    tier: 1,
  },
  {
    id: 'tide-crawler',
    name: 'Tide Crawler',
    color: '#38bdf8',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><ellipse cx="12" cy="13" rx="9" ry="5" fill="#0ea5e9"/><rect x="6" y="10" width="3" height="2" fill="#0369a1"/><rect x="15" y="10" width="3" height="2" fill="#0369a1"/><circle cx="8" cy="9" r="1.5" fill="#fcd34d"/><circle cx="16" cy="9" r="1.5" fill="#fcd34d"/></svg>`,
    preferredTerrain: [0, 1],
    description: 'Intertidal crustacean that shuttles mud between reefs and tidal flats, expert burrower in wet sand.',
    aggression: 22, strength: 9, defense: 11, maxHealth: 26, speed: 1.1, size: 1, hasTerritory: true,
    tags: ['aquatic', 'burrower'],
    tier: 1,
  },
  {
    id: 'glass-wisp',
    name: 'Glass Wisp',
    color: '#e9d5ff',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><polygon points="12,5 17,13 12,21 7,13" fill="#c084fc"/><rect x="10" y="11" width="4" height="4" fill="#fae8ff" opacity="0.8"/><circle cx="12" cy="12" r="2" fill="#7c3aed"/></svg>`,
    preferredTerrain: [3],
    description: 'Fragile silica-framed psychic floater humming with resonance in alpine thin air.',
    aggression: 5, strength: 2, defense: 8, maxHealth: 14, speed: 2.4, size: 1, hasTerritory: true,
    tags: ['crystalline', 'photic', 'psionic'],
    tier: 1,
  },
  {
    id: 'brine-mauler',
    name: 'Brine Mauler',
    color: '#1d4ed8',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><ellipse cx="12" cy="12" rx="10" ry="7" fill="#2563eb"/><rect x="4" y="10" width="4" height="5" rx="1" fill="#1e3a8a"/><path d="M16 14 L21 13 L21 17 Z" fill="#fca5a5"/><circle cx="9" cy="11" r="2" fill="#fef08a"/></svg>`,
    preferredTerrain: [0],
    description: 'Salty ocean apex that tears through reefs; hyper-aggressive territorial guardian of brine trenches.',
    aggression: 88, strength: 28, defense: 14, maxHealth: 48, speed: 2.1, size: 1, hasTerritory: true,
    tags: ['aquatic', 'apex'],
    tier: 2,
  },
  {
    id: 'husk-walker',
    name: 'Husk Walker',
    color: '#d97706',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="8" width="6" height="10" rx="2" fill="#92400e"/><rect x="7" y="12" width="2" height="6" fill="#78350f"/><rect x="15" y="12" width="2" height="6" fill="#78350f"/><circle cx="10" cy="6" r="2" fill="#fde68a"/><circle cx="14" cy="6" r="2" fill="#fde68a"/></svg>`,
    preferredTerrain: [2, 1],
    description: 'Symbiotic dunes stalker cloaked in host husks — thermal-adapt pack hunter of the wastes.',
    aggression: 55, strength: 16, defense: 18, maxHealth: 38, speed: 1.4, size: 1, hasTerritory: true,
    tags: ['pack', 'symbiote', 'thermal'],
    tier: 2,
  },
];

/** Lookup native species definitions (non-hybrid). */
export function findNativeCreatureDef(id: string): CreatureTypeDef | undefined {
  return CREATURE_CATALOG.find((c) => c.id === id);
}

// ── Territory Generation ──

function hash(seed: number): number {
  let h = seed;
  h = (h * 16807) % 2147483647;
  return (h - 1) / 2147483646;
}

function pickOne<T>(arr: readonly T[], seed: number): T {
  return arr[Math.floor(hash(seed) * arr.length)];
}

function randInt(min: number, max: number, seed: number): number {
  return min + Math.floor(hash(seed) * (max - min + 1));
}

function getTerrainAt(map: (0|1|2|3)[][], x: number, y: number): 0|1|2|3 {
  if (y < 0 || y >= map.length || x < 0 || x >= map[0].length) return 0;
  return map[y][x];
}

function isLand(map: (0|1|2|3)[][], x: number, y: number): boolean {
  return getTerrainAt(map, x, y) !== 0;
}

function findLandBounds(map: (0|1|2|3)[][]): { minX: number; minY: number; maxX: number; maxY: number }[] {
  const SIZE = map.length;
  const visited = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));
  const landmasses: { minX: number; minY: number; maxX: number; maxY: number }[] = [];

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!visited[y][x] && isLand(map, x, y)) {
        // BFS to find this landmass
        const stack: [number, number][] = [[x, y]];
        let minX = x, minY = y, maxX = x, maxY = y;
        while (stack.length > 0) {
          const [cx, cy] = stack.pop()!;
          if (cx < 0 || cx >= SIZE || cy < 0 || cy >= SIZE) continue;
          if (visited[cy][cx] || !isLand(map, cx, cy)) continue;
          visited[cy][cx] = true;
          minX = Math.min(minX, cx); minY = Math.min(minY, cy);
          maxX = Math.max(maxX, cx); maxY = Math.max(maxY, cy);
          stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
        }
        landmasses.push({ minX, minY, maxX, maxY });
      }
    }
  }
  return landmasses;
}

function dominantTerrainInBox(
  map: (0|1|2|3)[][],
  minX: number, minY: number,
  maxX: number, maxY: number
): 0|1|2|3 {
  const counts = [0, 0, 0, 0];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const t = getTerrainAt(map, x, y);
      counts[t]++;
    }
  }
  let best = 0;
  for (let i = 1; i < 4; i++) if (counts[i] > counts[best]) best = i;
  return best as 0|1|2|3;
}

function matchesPreferred(type: CreatureTypeDef, terrain: 0|1|2|3): boolean {
  return type.preferredTerrain.includes(terrain);
}

function subdivideLandmass(
  map: (0|1|2|3)[][],
  bounds: { minX: number; minY: number; maxX: number; maxY: number },
  seed: number
): { minX: number; minY: number; maxX: number; maxY: number; terrain: 0|1|2|3 }[] {
  const { minX, minY, maxX, maxY } = bounds;
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;

  // Only large landmasses get subdivided
  if (width < 20 || height < 20) {
    const terrain = dominantTerrainInBox(map, minX, minY, maxX, maxY);
    if (terrain === 0) return []; // all water = skip
    return [{ minX, minY, maxX, maxY, terrain }];
  }

  const divisions: { minX: number; minY: number; maxX: number; maxY: number; terrain: 0|1|2|3 }[] = [];
  const cols = randInt(2, 4, seed);
  const rows = randInt(2, 4, seed + 1);
  const cellW = Math.floor(width / cols);
  const cellH = Math.floor(height / rows);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sx = minX + c * cellW;
      const sy = minY + r * cellH;
      const ex = c === cols - 1 ? maxX : Math.min(maxX, sx + cellW - 1);
      const ey = r === rows - 1 ? maxY : Math.min(maxY, sy + cellH - 1);
      // Only add if there's land
      let hasLand = false;
      for (let y = sy; y <= ey && !hasLand; y++) {
        for (let x = sx; x <= ex && !hasLand; x++) {
          if (isLand(map, x, y)) hasLand = true;
        }
      }
      if (hasLand) {
        const terrain = dominantTerrainInBox(map, sx, sy, ex, ey);
        if (terrain !== 0) divisions.push({ minX: sx, minY: sy, maxX: ex, maxY: ey, terrain });
      }
    }
  }

  return divisions.length > 0 ? divisions : [{ minX, minY, maxX, maxY, terrain: dominantTerrainInBox(map, minX, minY, maxX, maxY) }];
}

function findLandCellInBox(
  map: (0|1|2|3)[][],
  minX: number, minY: number,
  maxX: number, maxY: number,
  seed: number
): { x: number; y: number } | null {
  const landCells: { x: number; y: number }[] = [];
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (isLand(map, x, y)) landCells.push({ x, y });
    }
  }
  if (landCells.length === 0) return null;
  return landCells[randInt(0, landCells.length - 1, seed)];
}

/** Colony tile may be water — snap to closest land tile. */
function landOrNearestLand(
  map: (0|1|2|3)[][],
  sx: number,
  sy: number,
  maxRing = 56
): { x: number; y: number } | null {
  const H = map.length;
  const W = map[0]?.length ?? 0;
  if (sx >= 0 && sx < W && sy >= 0 && sy < H && isLand(map, sx, sy)) {
    return { x: sx, y: sy };
  }
  for (let r = 1; r <= maxRing; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const nx = sx + dx;
        const ny = sy + dy;
        if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
        if (isLand(map, nx, ny)) return { x: nx, y: ny };
      }
    }
  }
  return null;
}

/** Anchor tile for lab releases: center of research lab footprint, else first building. */
export function getLabReleaseAnchor(planet: Planet): { x: number; y: number } | null {
  const buildings = planet.buildings || [];
  const lab = buildings.find((b) => b.typeId === 'research-lab');
  if (lab) return { x: lab.x + 1, y: lab.y + 1 };
  const base = buildings[0];
  if (!base) return null;
  return { x: base.x, y: base.y };
}

/**
 * Land tile a few steps away from the lab on the same landmass (wild release / deploy exit).
 * Falls back to continent random if the ring is empty.
 */
export function findLandSpawnNearLab(
  gridMap: (0 | 1 | 2 | 3)[][],
  anchorX: number,
  anchorY: number,
  seed: number,
  minSteps = 2,
  maxSteps = 18
): { x: number; y: number } | null {
  const start = landOrNearestLand(gridMap, anchorX, anchorY);
  if (!start) return null;
  const H = gridMap.length;
  const W = gridMap[0].length;
  const dist = new Map<string, number>();
  const q: { x: number; y: number }[] = [start];
  dist.set(`${start.x},${start.y}`, 0);
  const candidates: { x: number; y: number }[] = [];

  for (let qi = 0; qi < q.length; qi++) {
    const cur = q[qi]!;
    const d = dist.get(`${cur.x},${cur.y}`)!;
    if (d >= minSteps && d <= maxSteps) candidates.push(cur);
    if (d >= maxSteps) continue;
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ] as const) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      if (!isLand(gridMap, nx, ny)) continue;
      const k = `${nx},${ny}`;
      if (dist.has(k)) continue;
      dist.set(k, d + 1);
      q.push({ x: nx, y: ny });
    }
  }

  if (candidates.length > 0) {
    return candidates[randInt(0, candidates.length - 1, seed)];
  }
  return findRandomLandOnSameContinent(gridMap, anchorX, anchorY, seed);
}

/**
 * Random land cell in the same 4-connected landmass as the colony (first building),
 * so lab-born fauna roam one continent instead of spawning on a distant island.
 */
export function findRandomLandOnSameContinent(
  map: (0|1|2|3)[][],
  buildX: number,
  buildY: number,
  seed: number
): { x: number; y: number } | null {
  const start = landOrNearestLand(map, buildX, buildY);
  if (!start) return null;
  const H = map.length;
  const W = map[0].length;
  const visited = new Set<string>();
  const queue: { x: number; y: number }[] = [start];
  visited.add(`${start.x},${start.y}`);
  const cells: { x: number; y: number }[] = [];
  while (queue.length) {
    const c = queue.shift()!;
    cells.push(c);
    for (const [dx, dy] of [
      [0, -1],
      [0, 1],
      [-1, 0],
      [1, 0],
    ] as const) {
      const nx = c.x + dx;
      const ny = c.y + dy;
      if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
      if (!isLand(map, nx, ny)) continue;
      const k = `${nx},${ny}`;
      if (visited.has(k)) continue;
      visited.add(k);
      queue.push({ x: nx, y: ny });
    }
  }
  if (cells.length === 0) return null;
  return cells[randInt(0, cells.length - 1, seed)];
}

function labCreatureIconSeed(id: string, creatureIndex: number, labOrigin: string, seed?: number): number {
  if (seed != null) return Math.abs(seed) % 2147483647;
  let h = 2166136261;
  for (const part of [id, String(creatureIndex), labOrigin]) {
    for (let i = 0; i < part.length; i++) h = Math.imul(h ^ part.charCodeAt(i), 16777619);
  }
  return Math.abs(h | 0) % 2147483647;
}

function makeCreatureId(planetId: string, typeId: string, idx: number): string {
  return `creature-${planetId}-${typeId}-${idx}`;
}

function makeTerritoryId(planetId: string, idx: number): string {
  return `territory-${planetId}-${idx}`;
}

/** Generate creatures and territories for a single planet */
export function generateCreaturesForPlanet(
  planet: Planet,
  seed: number
): { creatures: Creature[]; creatureTerritories: CreatureTerritory[] } {
  const map = planet.gridMap;
  if (!map) return { creatures: [], creatureTerritories: [] };

  const landmasses = findLandBounds(map);
  if (landmasses.length === 0) return { creatures: [], creatureTerritories: [] };

  const territories: CreatureTerritory[] = [];
  let territoryIdx = 0;

  for (let li = 0; li < landmasses.length; li++) {
    const land = landmasses[li];
    const divs = subdivideLandmass(map, land, seed + li * 7919);
    for (const d of divs) {
      // Pick a creature type matching this territory's terrain
      const candidates = CREATURE_CATALOG.filter(t => matchesPreferred(t, d.terrain));
      const typeDef = candidates.length > 0
        ? pickOne(candidates, seed + territoryIdx * 9973)
        : pickOne(CREATURE_CATALOG, seed + territoryIdx * 9973);

      territories.push({
        id: makeTerritoryId(planet.id, territoryIdx),
        planetId: planet.id,
        typeId: typeDef.id,
        minX: d.minX,
        minY: d.minY,
        maxX: d.maxX,
        maxY: d.maxY,
        terrainType: d.terrain,
      });
      territoryIdx++;
    }
  }

  // Now spawn creatures inside their respective territories
  const creatures: Creature[] = [];
  let creatureIdx = 0;

  for (const territory of territories) {
    const typeDef = CREATURE_CATALOG.find(t => t.id === territory.typeId)!;
    const territoryArea = (territory.maxX - territory.minX + 1) * (territory.maxY - territory.minY + 1);
    // Small territories: 1 creature, medium: 2–3, large: 3–6 (slightly higher density so the map feels more alive)
    let count = 1;
    if (territoryArea > 200) count = randInt(2, 3, seed + creatureIdx * 131);
    if (territoryArea > 600) count = randInt(3, 6, seed + creatureIdx * 131);

    for (let i = 0; i < count; i++) {
      const cell = findLandCellInBox(map, territory.minX, territory.minY, territory.maxX, territory.maxY, seed + creatureIdx * 3137);
      if (!cell) continue;

      creatures.push({
        id: makeCreatureId(planet.id, typeDef.id, creatureIdx),
        typeId: typeDef.id,
        name: typeDef.name,
        x: cell.x,
        y: cell.y,
        size: typeDef.size,
        territoryId: territory.id,
        planetId: planet.id,
        stats: {
          health: typeDef.maxHealth,
          maxHealth: typeDef.maxHealth,
          speed: typeDef.speed,
          strength: typeDef.strength,
          defense: typeDef.defense,
          aggression: typeDef.aggression,
        },
        description: typeDef.description,
      });
      creatureIdx++;
    }
  }

  // Also spawn territory-free creatures anywhere on land
  const freeTypes = CREATURE_CATALOG.filter(t => !t.hasTerritory);
  for (const typeDef of freeTypes) {
    // Each free-roaming type gets 2–5 individuals planet-wide
    const count = randInt(2, 5, seed + creatureIdx * 5009);
    for (let i = 0; i < count; i++) {
      const cell = findLandCellInBox(map, 0, 0, map.length - 1, map[0].length - 1, seed + creatureIdx * 3137);
      if (!cell) continue;

      // Make a synthetic territory ID for consistency
      const freeTerritoryId = `free-${planet.id}-${typeDef.id}`;

      creatures.push({
        id: makeCreatureId(planet.id, typeDef.id, creatureIdx),
        typeId: typeDef.id,
        name: typeDef.name,
        x: cell.x,
        y: cell.y,
        size: typeDef.size,
        territoryId: freeTerritoryId,
        planetId: planet.id,
        stats: {
          health: typeDef.maxHealth,
          maxHealth: typeDef.maxHealth,
          speed: typeDef.speed,
          strength: typeDef.strength,
          defense: typeDef.defense,
          aggression: typeDef.aggression,
        },
        description: typeDef.description,
      });
      creatureIdx++;
    }
  }

  return { creatures, creatureTerritories: territories };
}

export type LabCreatureOrigin = 'release' | 'deploy';

export interface CreateCreatureFromTypeOpts {
  /** Strongly recommended: hybrid instance id for stable iconSeed. */
  seed?: number;
  lineageParentTypeIds?: [string, string];
  labOrigin?: LabCreatureOrigin;
}

/** Spawn a single creature instance (e.g. lab-released or deployed hybrid) on valid land. */
export function createCreatureFromTypeDef(
  planet: Planet,
  typeDef: CreatureTypeDef,
  creatureIndex: number,
  opts?: CreateCreatureFromTypeOpts
): Creature | null {
  const map = planet.gridMap;
  if (!map?.length) return null;

  const bx = planet.buildings[0]?.x ?? Math.floor(map[0].length / 2);
  const by = planet.buildings[0]?.y ?? Math.floor(map.length / 2);
  const spreadSeed = (opts?.seed ?? Date.now()) + creatureIndex * 7919;

  const anchor = opts?.labOrigin ? getLabReleaseAnchor(planet) : null;
  const cell =
    opts?.labOrigin && anchor
      ? findLandSpawnNearLab(map, anchor.x, anchor.y, spreadSeed)
      : opts?.labOrigin
        ? findRandomLandOnSameContinent(map, bx, by, spreadSeed)
        : findLandCellInBox(map, 0, 0, map.length - 1, map[0].length - 1, spreadSeed);
  if (!cell) return null;

  const id = makeCreatureId(planet.id, typeDef.id, creatureIndex);
  const lineage = opts?.lineageParentTypeIds ?? typeDef.parentTypeIds;
  const lab = opts?.labOrigin;

  const creature: Creature = {
    id,
    typeId: typeDef.id,
    name: typeDef.name,
    x: cell.x,
    y: cell.y,
    size: typeDef.size,
    territoryId:
      lab === 'deploy' ? `lab-deploy-${id}` : lab === 'release' ? `lab-release-${id}` : `wild-${id}`,
    planetId: planet.id,
    stats: {
      health: typeDef.maxHealth,
      maxHealth: typeDef.maxHealth,
      speed: typeDef.speed,
      strength: typeDef.strength,
      defense: typeDef.defense,
      aggression: typeDef.aggression,
    },
    description: typeDef.description,
    studied: false,
  };

  if (lab && lineage?.[0] && lineage[1]) {
    creature.lineageParentTypeIds = lineage;
    creature.iconSeed = labCreatureIconSeed(id, creatureIndex, lab, opts?.seed);
    creature.labOrigin = lab;
  }

  return creature;
}
