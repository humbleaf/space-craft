import { Creature, CreatureTerritory, Planet } from './types';

// ── Creature Type Catalog (static, per game ─ not per planet) ──

export interface CreatureTypeDef {
  id: string;
  name: string;
  color: string;
  svg: string; // 24×24 pixel-art SVG (base unit, rendered at size*cell)
  preferredTerrain: (0 | 1 | 2 | 3)[]; // 0=water,1=grassland,2=desert,3=mountain
  description: string;
  aggression: number; // 0-100
  strength: number;   // 1-50
  defense: number;    // 1-50
  maxHealth: number;  // 1-100
  speed: number;      // tiles per second (roughly)
  size: number;        // width/height in grid squares (1=1×1, 2=2×2, etc.)
  hasTerritory: boolean; // if false, roams any land on the planet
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
  },
  {
    id: 'sand-wyrm',
    name: 'Sand Wyrm',
    color: '#d4a574',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="11" width="16" height="3" fill="#c2a060"/><rect x="6" y="10" width="2" height="1" fill="#a08050"/><rect x="16" y="10" width="2" height="1" fill="#a08050"/><rect x="8" y="14" width="2" height="1" fill="#a08050"/><rect x="14" y="14" width="2" height="1" fill="#a08050"/><rect x="18" y="12" width="3" height="1" fill="#e8c880"/><rect x="3" y="12" width="2" height="1" fill="#e8c880"/></svg>`,
    preferredTerrain: [2],
    description: 'A flat-bodied annelid that swims just beneath the surface of dune seas. Surprisingly fast.',
    aggression: 30, strength: 12, defense: 4, maxHealth: 24, speed: 2, size: 1, hasTerritory: true,
  },
  {
    id: 'crystal-mite',
    name: 'Crystal Mite',
    color: '#a5f3fc',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="5" width="2" height="4" fill="#67e8f9"/><rect x="9" y="9" width="6" height="6" fill="#22d3ee"/><rect x="10" y="10" width="2" height="2" fill="#0891b2"/><rect x="13" y="10" width="2" height="2" fill="#0891b2"/><rect x="8" y="11" width="2" height="2" fill="#cffafe"/><rect x="14" y="11" width="2" height="2" fill="#cffafe"/><rect x="11" y="15" width="2" height="4" fill="#67e8f9"/></svg>`,
    preferredTerrain: [3],
    description: 'A silicon-based organism that grows mineral carapaces from dissolved minerals in mountain springs.',
    aggression: 10, strength: 3, defense: 15, maxHealth: 30, speed: 0.8, size: 1, hasTerritory: true,
  },
  {
    id: 'mire-leech',
    name: 'Mire Leech',
    color: '#a78bfa',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="6" width="4" height="12" rx="1" fill="#8b5cf6"/><rect x="11" y="8" width="2" height="2" fill="#6d28d9"/><rect x="11" y="12" width="2" height="2" fill="#6d28d9"/><rect x="8" y="9" width="2" height="6" fill="#a78bfa" rx="1"/><rect x="14" y="9" width="2" height="6" fill="#a78bfa" rx="1"/></svg>`,
    preferredTerrain: [1, 0],
    description: 'A spongy amphibian that thrives in marshy borderlands between water and grassland.',
    aggression: 25, strength: 8, defense: 5, maxHealth: 22, speed: 1.2, size: 1, hasTerritory: true,
  },
  {
    id: 'ash-strider',
    name: 'Ash Strider',
    color: '#9ca3af',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="7" width="4" height="10" fill="#6b7280"/><rect x="9" y="5" width="1" height="4" fill="#4b5563"/><rect x="14" y="5" width="1" height="4" fill="#4b5563"/><rect x="8" y="12" width="2" height="3" fill="#9ca3af"/><rect x="14" y="12" width="2" height="3" fill="#9ca3af"/><rect x="10" y="17" width="1" height="2" fill="#374151"/><rect x="13" y="17" width="1" height="2" fill="#374151"/></svg>`,
    preferredTerrain: [2, 3],
    description: 'Tall, gaunt biped that wanders the wastes and high plateaus. Highly territorial.',
    aggression: 60, strength: 18, defense: 8, maxHealth: 35, speed: 1.8, size: 1, hasTerritory: true,
  },
  {
    id: 'void-spider',
    name: 'Void Spider',
    color: '#1f2937',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="11" y="10" width="2" height="4" fill="#374151"/><rect x="10" y="11" width="4" height="2" fill="#4b5563"/><rect x="8" y="8" width="2" height="2" fill="#1f2937"/><rect x="14" y="8" width="2" height="2" fill="#1f2937"/><rect x="7" y="14" width="3" height="1" fill="#1f2937"/><rect x="14" y="14" width="3" height="1" fill="#1f2937"/><rect x="6" y="7" width="2" height="1" fill="#111827"/><rect x="16" y="7" width="2" height="1" fill="#111827"/></svg>`,
    preferredTerrain: [3, 2],
    description: 'A shadowy arachnid found in deep cave systems and radioactive crevasses. Ambush predator.',
    aggression: 75, strength: 22, defense: 6, maxHealth: 28, speed: 2.5, size: 1, hasTerritory: true,
  },
  {
    id: 'plains-ram',
    name: 'Plains Ram',
    color: '#fca5a5',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="9" width="6" height="5" fill="#f87171"/><rect x="7" y="10" width="2" height="3" fill="#fca5a5"/><rect x="15" y="10" width="2" height="3" fill="#fca5a5"/><rect x="10" y="7" width="1" height="2" fill="#991b1b"/><rect x="13" y="7" width="1" height="2" fill="#991b1b"/><rect x="9" y="14" width="1" height="2" fill="#7f1d1d"/><rect x="14" y="14" width="1" height="2" fill="#7f1d1d"/></svg>`,
    preferredTerrain: [1, 2],
    description: 'A stocky ungulate with curled horns that charges when threatened. Valuable for xenobiology research.',
    aggression: 40, strength: 14, defense: 10, maxHealth: 32, speed: 2.2, size: 1, hasTerritory: true,
  },
  {
    id: 'deep-glider',
    name: 'Deep Glider',
    color: '#60a5fa',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="12" y="4" width="2" height="2" fill="#3b82f6"/><rect x="10" y="6" width="6" height="2" fill="#60a5fa"/><rect x="8" y="8" width="10" height="6" fill="#93c5fd" rx="1"/><rect x="10" y="10" width="2" height="2" fill="#1d4ed8"/><rect x="14" y="10" width="2" height="2" fill="#1d4ed8"/><rect x="11" y="14" width="4" height="3" fill="#2563eb"/></svg>`,
    preferredTerrain: [0, 1],
    description: 'An aquatic flyer that skims the surface of oceans and large lakes, feeding on plankton blooms.',
    aggression: 5, strength: 2, defense: 4, maxHealth: 15, speed: 3, size: 1, hasTerritory: true,
  },
  {
    id: 'boulder-behemoth',
    name: 'Boulder Behemoth',
    color: '#A0522D',
    svg: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" fill="#5D4037" rx="3"/><rect x="5" y="5" width="5" height="5" fill="#795548"/><rect x="14" y="5" width="5" height="5" fill="#795548"/><rect x="7" y="12" width="10" height="4" fill="#8D6E63"/><rect x="10" y="16" width="4" height="5" fill="#6D4C41"/><rect x="4" y="14" width="3" height="2" fill="#A1887F"/><rect x="17" y="14" width="3" height="2" fill="#A1887F"/></svg>`,
    preferredTerrain: [1, 2, 3],
    description: 'A massive living fortress of sediment and stone that drifts across the landscape. Ancient and slow-moving, it crushes anything in its path.',
    aggression: 45, strength: 35, defense: 40, maxHealth: 100, speed: 0.2, size: 2, hasTerritory: false,
  },
];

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
    // Small territories: 1 creature, medium: 1-2, large: 2-4
    let count = 1;
    if (territoryArea > 200) count = randInt(1, 2, seed + creatureIdx * 131);
    if (territoryArea > 600) count = randInt(2, 4, seed + creatureIdx * 131);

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
    // Each free-roaming type gets 1-3 individuals planet-wide
    const count = randInt(1, 3, seed + creatureIdx * 5009);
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
