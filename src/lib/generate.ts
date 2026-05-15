import { Planet, PlanetType, PlanetSize, PlanetRichness, StarSystem, Technology, ShipDesign, Empire, Leader } from './types';
import { generateCreaturesForPlanet } from './creatures';

const PLANET_NAMES = [
  'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa',
  'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon',
  'Phi', 'Chi', 'Psi', 'Omega', 'Prime', 'Secundus', 'Tertius', 'Quartus', 'Major', 'Minor',
];

const STAR_NAMES = [
  'Sol', 'Alpha Centauri', 'Sirius', 'Vega', 'Rigel', 'Betelgeuse', 'Antares', 'Altair', 'Deneb', 'Arcturus',
  'Procyon', 'Achernar', 'Hadar', 'Acrux', 'Gacrux', 'Spica', 'Regulus', 'Adhara', 'Castor', 'Pollux',
  'Fomalhaut', 'Denebola', 'Mimosa', 'Regor', 'Alnair', 'Alioth', 'Dubhe', 'Merak', 'Phecda', 'Megrez',
  'Mizar', 'Alkaid', 'Thuban', 'Kochab', 'Pherkad', 'Sadr', 'Sulafat', 'Sheliak', 'Albireo', 'Altarf',
  'Zosma', 'Chort', 'Algieba', 'Adhafera', 'Rasalas', 'Genam', 'Acubens', 'Tarf', 'Asellus', 'Muscida',
  'Alnilam', 'Mintaka', 'Saiph', 'Bellatrix', 'Meissa', 'Tabit', 'Trapezium', 'M42', 'M43', 'Trapezium',
  'Ruchbah', 'Caph', 'Schedar', 'Almach', 'Mirach', 'Hamal', 'Sheratan', 'Alrescha', 'Kullat Nunu',
];

const RACES = ['Human', 'Meklar', 'Psilon', 'Silicoid', 'Sakkra', 'Bulrathi', 'Darlok', 'Alkari'] as const;

const EMPIRE_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16',
];

const STAR_COLORS = ['#ffdd88', '#ffcc66', '#ffaa44', '#ff8866', '#ff6688', '#88ccff', '#aaddff', '#ffffff'];

// Seeded PRNG for deterministic generation
let _seed = 42;
function randS() {
  _seed = (_seed * 16807) % 2147483647;
  return (_seed - 1) / 2147483646;
}

export function setSeed(seed: number) {
  _seed = seed;
}

export function rand(max: number) {
  return Math.floor(randS() * max);
}

export function randFloat(min: number, max: number) {
  return randS() * (max - min) + min;
}

export function pickOne<T>(arr: readonly T[]): T {
  return arr[rand(arr.length)];
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generatePlanetName(starName: string, orbit: number): string {
  const suffix = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][orbit] || `${orbit + 1}`;
  return `${starName} ${suffix}`;
}

function noise2D(x: number, y: number, seed: number): number {
  // pseudo-random hash in [0,1]
  const sx = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453123;
  const sy = Math.sin(x * 43.132 + y * 23.712 + seed * 7.13) * 23421.4251;
  return (sx - Math.floor(sx)) * 0.5 + (sy - Math.floor(sy)) * 0.5;
}

function fbm(x: number, y: number, seed: number, octaves = 4): number {
  let total = 0;
  let amp = 0.5;
  let freq = 1;
  let maxAmp = 0;
  for (let i = 0; i < octaves; i++) {
    total += noise2D(x * freq, y * freq, seed + i * 31.4) * amp;
    maxAmp += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return total / maxAmp;
}

type ShapeType = 'circle' | 'square' | 'triangle' | 'diamond';

interface ContinentConfig {
  x: number;
  y: number;
  radius: number;
  shape: ShapeType;
  rotation: number;
  tendrils: {x: number; y: number; strength: number}[];
}

function generateTerrainMap(seed: number): (0|1|2|3)[][] {
  const SIZE = 128;
  const SHAPES: ShapeType[] = ['circle', 'square', 'triangle', 'diamond'];

  // --- 1. Continent count ---
  const continentCount = 2 + ((seed * 7 + 13) % 4); // 2–5

  // --- 2. Place continent centers with spacing ---
  const MIN_DIST = 42;
  const continents: ContinentConfig[] = [];
  let s = seed + 777;
  let attempts = 0;
  while (continents.length < continentCount && attempts < 3000) {
    attempts++;
    s = (s * 16807) % 2147483647;
    const cx = Math.floor(((s - 1) / 2147483646) * SIZE);
    s = (s * 16807) % 2147483647;
    const cy = Math.floor(((s - 1) / 2147483646) * SIZE);
    let ok = true;
    for (const c of continents) {
      const dx = cx - c.x, dy = cy - c.y;
      if (Math.sqrt(dx * dx + dy * dy) < MIN_DIST) { ok = false; break; }
    }
    if (ok) {
      s = (s * 16807) % 2147483647;
      const radius = 44 + Math.floor(((s - 1) / 2147483646) * 16); // 44–60
      s = (s * 16807) % 2147483647;
      const shapeIdx = Math.floor(((s - 1) / 2147483646) * SHAPES.length);
      const shape = SHAPES[shapeIdx];
      s = (s * 16807) % 2147483647;
      const rotation = ((s - 1) / 2147483646) * Math.PI * 2;

      // Generate tendrils: random boundary rollouts
      const tendrils: {x: number; y: number; strength: number}[] = [];
      const TENDRIL_COUNT = 24 + Math.floor(((s - 1) / 2147483646) * 16); // 24–40
      for (let t = 0; t < TENDRIL_COUNT; t++) {
        s = (s * 16807) % 2147483647;
        const angle = ((s - 1) / 2147483646) * Math.PI * 2;
        // Boundary point on the shape
        const bx = cx + Math.cos(angle) * radius * 0.85;
        const by = cy + Math.sin(angle) * radius * 0.85;
        // Walk outward: 5–12 steps
        s = (s * 16807) % 2147483647;
        const steps = 5 + Math.floor(((s - 1) / 2147483646) * 8);
        let wx = bx, wy = by;
        for (let step = 0; step < steps; step++) {
          s = (s * 16807) % 2147483647;
          const dirAngle = angle + (((s - 1) / 2147483646) - 0.5) * 1.2;
          s = (s * 16807) % 2147483647;
          const stepLen = 1.8 + ((s - 1) / 2147483646) * 2.5; // 1.8–4.3
          wx += Math.cos(dirAngle) * stepLen;
          wy += Math.sin(dirAngle) * stepLen;
          tendrils.push({
            x: Math.round(wx),
            y: Math.round(wy),
            strength: 0.20 * (1 - step / steps)
          });
        }
      }

      continents.push({ x: cx, y: cy, radius, shape, rotation, tendrils });
    }
  }

  // --- 3. Build binary land mask from shapes + tendrils + micro-noise ---
  const landMask: boolean[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < SIZE; x++) {
      // Very slight warp for organic coastlines (±1.5px)
      const warpX = x + fbm(x / 10 + seed, y / 10 + seed * 2, seed + 500, 3) * 1.5;
      const warpY = y + fbm(x / 10 + seed * 3, y / 10 + seed * 4, seed + 600, 3) * 1.5;

      let isLand = false;
      let nearestND = Infinity;
      let nearestC: ContinentConfig | null = null;
      for (const c of continents) {
        const nd = shapeNormDist(warpX, warpY, c);
        if (nd < nearestND) { nearestND = nd; nearestC = c; }
      }

      // Inside the shape → land
      if (nearestND <= 1.08) isLand = true;

      // Near a tendril → land (extends arms from boundary)
      if (!isLand && nearestC) {
        for (const t of nearestC.tendrils) {
          const tdx = x - t.x, tdy = y - t.y;
          const td = Math.sqrt(tdx * tdx + tdy * tdy);
          if (td < 5) { isLand = true; break; }
        }
      }

      // Micro noise: gently nudge boundary cells
      if (nearestND > 0.85 && nearestND < 1.25) {
        const micro = fbm(x / 3, y / 3, seed + 700, 2);
        if (micro > 0.52 && nearestND <= 1.08) isLand = true;
        if (micro <= 0.48 && nearestND > 1.08) isLand = false;
      }

      row.push(isLand);
    }
    landMask.push(row);
  }

  // --- 4. Terrain type noise: spatial, NOT distance-based ---
  const terrainNoise: number[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: number[] = [];
    for (let x = 0; x < SIZE; x++) {
      const n1 = fbm(x / 14, y / 14, seed + 4000, 4);
      const n2 = fbm(x / 6,  y / 6,  seed + 5000, 3) * 0.4;
      row.push(Math.max(0, Math.min(1, n1 + n2)));
    }
    terrainNoise.push(row);
  }

  // --- 5. Connected-component cleanup ---
  const isWater: boolean[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < SIZE; x++) row.push(!landMask[y][x]);
    isWater.push(row);
  }

  let waterLabels = labelConnectedComponents(isWater, SIZE);
  let waterSizes = computeComponentSizes(waterLabels, SIZE);

  const isLand2: boolean[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: boolean[] = [];
    for (let x = 0; x < SIZE; x++) row.push(!isWater[y][x]);
    isLand2.push(row);
  }
  let landLabels = labelConnectedComponents(isLand2, SIZE);
  let landSizes = computeComponentSizes(landLabels, SIZE);

  // Drop tiny land fragments (< 20 cells)
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (landLabels[y][x] > 0 && (landSizes.get(landLabels[y][x]) || 0) < 20) {
        isWater[y][x] = true;
      }
    }
  }

  // Absorb tiny water puddles (< 80 cells)
  waterLabels = labelConnectedComponents(isWater, SIZE);
  waterSizes = computeComponentSizes(waterLabels, SIZE);

  const sortedWater = Array.from(waterSizes.entries()).sort((a, b) => b[1] - a[1]);
  const keepWater = new Set<number>();
  for (let i = 0; i < Math.min(3, sortedWater.length); i++) keepWater.add(sortedWater[i][0]);
  for (const [label, size] of sortedWater) {
    if (size > 80) keepWater.add(label);
  }
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (waterLabels[y][x] > 0 && !keepWater.has(waterLabels[y][x])) {
        isWater[y][x] = false;
      }
    }
  }

  // Final re-label
  waterLabels = labelConnectedComponents(isWater, SIZE);
  waterSizes = computeComponentSizes(waterLabels, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) isLand2[y][x] = !isWater[y][x];
  }
  landLabels = labelConnectedComponents(isLand2, SIZE);
  landSizes = computeComponentSizes(landLabels, SIZE);

  // --- 6. Terrain type assignment (spatial noise) ---
  const map: (0|1|2|3)[][] = [];
  for (let y = 0; y < SIZE; y++) {
    const row: (0|1|2|3)[] = [];
    for (let x = 0; x < SIZE; x++) {
      if (isWater[y][x]) {
        row.push(0); // water
      } else {
        const n = terrainNoise[y][x];
        if (n < 0.30) row.push(1); // grassland (lowest)
        else if (n < 0.55) row.push(2); // desert
        else row.push(3); // mountain (highest)
      }
    }
    map.push(row);
  }
  return map;
}

/** Normalized distance from point (px,py) to a continent's shape boundary.
 *  0 = near centroid, 1 = on boundary, >1 = outside. */
function shapeNormDist(px: number, py: number, c: ContinentConfig): number {
  const dx = px - c.x;
  const dy = py - c.y;
  const cosR = Math.cos(c.rotation);
  const sinR = Math.sin(c.rotation);
  const rdx = dx * cosR + dy * sinR;
  const rdy = -dx * sinR + dy * cosR;

  switch (c.shape) {
    case 'circle':
      return Math.sqrt(rdx * rdx + rdy * rdy) / c.radius;
    case 'square':
      return Math.max(Math.abs(rdx), Math.abs(rdy)) / (c.radius * 0.90);
    case 'diamond':
      return (Math.abs(rdx) + Math.abs(rdy)) / (c.radius * 0.78);
    case 'triangle':
      return triangleNormDist(px, py, c.x, c.y, c.radius, c.rotation);
  }
}

/** Returns normalized distance for a triangle shape.
 *  0 = near centroid, 1 = on boundary, >1 = outside */
function triangleNormDist(px: number, py: number, cx: number, cy: number, radius: number, rotation: number): number {
  const r = radius * 1.1;
  const a0 = rotation;
  const a1 = a0 + (2 * Math.PI / 3);
  const a2 = a0 + (4 * Math.PI / 3);
  const v = [
    { x: cx + Math.cos(a0) * r, y: cy + Math.sin(a0) * r },
    { x: cx + Math.cos(a1) * r, y: cy + Math.sin(a1) * r },
    { x: cx + Math.cos(a2) * r, y: cy + Math.sin(a2) * r }
  ];

  const d01 = lineSide(px, py, v[0], v[1]);
  const d12 = lineSide(px, py, v[1], v[2]);
  const d20 = lineSide(px, py, v[2], v[0]);

  const inside = (d01 >= -0.001 && d12 >= -0.001 && d20 >= -0.001) || (d01 <= 0.001 && d12 <= 0.001 && d20 <= 0.001);
  const nearestEdge = Math.min(Math.abs(d01), Math.abs(d12), Math.abs(d20));

  if (inside) return 1 - nearestEdge / (radius * 0.7);
  return 1 + nearestEdge / (radius * 0.7);
}

function lineSide(px: number, py: number, a: {x: number; y: number}, b: {x: number; y: number}): number {
  return (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
}

// ---- Connected Component Utilities ----

function labelConnectedComponents(mask: boolean[][], SIZE: number): number[][] {
  const labels: number[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  let nextLabel = 1;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (mask[y][x] && labels[y][x] === 0) {
        floodFill(mask, labels, x, y, nextLabel, SIZE);
        nextLabel++;
      }
    }
  }
  return labels;
}

function floodFill(mask: boolean[][], labels: number[][], sx: number, sy: number, label: number, SIZE: number) {
  const stack: [number, number][] = [[sx, sy]];
  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) continue;
    if (!mask[y][x] || labels[y][x] !== 0) continue;
    labels[y][x] = label;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}

function computeComponentSizes(labels: number[][], SIZE: number): Map<number, number> {
  const sizes = new Map<number, number>();
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const label = labels[y][x];
      if (label > 0) sizes.set(label, (sizes.get(label) || 0) + 1);
    }
  }
  return sizes;
}

function generatePlanet(starId: string, starName: string, orbit: number): Planet {
  const typeRoll = randS();
  let type: PlanetType;
  if (typeRoll < 0.05) type = 'Toxic';
  else if (typeRoll < 0.12) type = 'Radiated';
  else if (typeRoll < 0.22) type = 'Barren';
  else if (typeRoll < 0.35) type = 'Desert';
  else if (typeRoll < 0.50) type = 'Tundra';
  else if (typeRoll < 0.70) type = 'Ocean';
  else if (typeRoll < 0.90) type = 'Terran';
  else type = 'Gaia';

  const sizeRoll = randS();
  let size: PlanetSize;
  if (sizeRoll < 0.15) size = 'Tiny';
  else if (sizeRoll < 0.35) size = 'Small';
  else if (sizeRoll < 0.65) size = 'Medium';
  else if (sizeRoll < 0.85) size = 'Large';
  else size = 'Huge';

  const richRoll = randS();
  let richness: PlanetRichness;
  if (richRoll < 0.05) richness = 'Ultra Poor';
  else if (richRoll < 0.20) richness = 'Poor';
  else if (richRoll < 0.70) richness = 'Abundant';
  else if (richRoll < 0.90) richness = 'Rich';
  else richness = 'Ultra Rich';

  const sizePopMap: Record<PlanetSize, number> = {
    Tiny: 2, Small: 4, Medium: 6, Large: 8, Huge: 10
  };
  const typeMod: Record<PlanetType, number> = {
    Toxic: 0.2, Radiated: 0.3, Barren: 0.4, Desert: 0.6,
    Tundra: 0.8, Ocean: 1.0, Terran: 1.2, Gaia: 1.5
  };

  const maxPop = Math.floor(sizePopMap[size] * typeMod[type]);
  const factories = type === 'Gaia' || type === 'Terran' ? Math.floor(maxPop * 0.3) : 0;

  // every planet gets a 128x128 procedural terrain map
  const terrainSeed = starId.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + orbit * 1337;
  const gridMap = generateTerrainMap(terrainSeed);

  // generate creatures and territories
  const creatureSeed = terrainSeed + orbit * 7919 + 999;
  const tempPlanet: Planet = {
    id: `${starId}-p${orbit}`,
    name: generatePlanetName(starName, orbit),
    starId, orbit, type, size, richness,
    population: 0, maxPopulation: maxPop,
    factories, maxFactories: maxPop,
    production: 0, research: 0, owner: null,
    shield: 0, missileBases: 0,
    hasStargate: false, hasScanner: false,
    terraformLevel: 0, taxRate: 20,
    ecoSpending: 30, indSpending: 40, resSpending: 30,
    food: 0, pollution: 0, growthRate: 1.0,
    buildQueue: [], planetBuildQueue: [], buildings: [],
    gridCols: 128, gridRows: 128, gridMap,
  };
  const { creatures, creatureTerritories } = generateCreaturesForPlanet(tempPlanet, creatureSeed);

  return {
    id: `${starId}-p${orbit}`,
    name: generatePlanetName(starName, orbit),
    starId,
    orbit,
    type,
    size,
    richness,
    population: 0,
    maxPopulation: maxPop,
    factories,
    maxFactories: maxPop,
    production: 0,
    research: 0,
    owner: null,
    shield: 0,
    missileBases: 0,
    hasStargate: false,
    hasScanner: false,
    terraformLevel: 0,
    taxRate: 20,
    ecoSpending: 30,
    indSpending: 40,
    resSpending: 30,
    food: 0,
    pollution: 0,
    growthRate: 1.0,
    buildQueue: [],
    planetBuildQueue: [],
    buildings: [],
    gridCols: 128,
    gridRows: 128,
    gridMap,
    creatures,
    creatureTerritories,
  };
}

function generateStarSystem(id: string, name: string, x: number, y: number, z: number): StarSystem {
  const planetCount = rand(5) + 1;
  const planets: Planet[] = [];
  for (let i = 0; i < planetCount; i++) {
    planets.push(generatePlanet(id, name, i));
  }
  return {
    id,
    name,
    x,
    y,
    z,
    color: pickOne(STAR_COLORS),
    size: randFloat(0.3, 0.8),
    planets,
    wormholeTo: null,
    nebulaType: randS() < 0.1 ? pickOne(['Red', 'Blue', 'Green', 'Purple']) : null,
    owner: null,
  };
}

const TECH_TREES: Technology[] = [
  { id: 'comp-1', name: 'Electronic Computer', category: 'Computer', level: 1, cost: 50, description: '+10% research', effects: { researchBonus: 10 }, researched: false, researching: false, progress: 0 },
  { id: 'comp-2', name: 'Optronic Computer', category: 'Computer', level: 2, cost: 150, description: '+20% research', effects: { researchBonus: 20 }, researched: false, researching: false, progress: 0 },
  { id: 'comp-3', name: 'Positronic Computer', category: 'Computer', level: 3, cost: 400, description: '+30% research', effects: { researchBonus: 30 }, researched: false, researching: false, progress: 0 },
  { id: 'cons-1', name: 'Reinforced Hull', category: 'Construction', level: 1, cost: 50, description: '+25% hull points', effects: { hullBonus: 25 }, researched: false, researching: false, progress: 0 },
  { id: 'cons-2', name: 'Titanium Armor', category: 'Construction', level: 2, cost: 150, description: '+50% hull points', effects: { hullBonus: 50 }, researched: false, researching: false, progress: 0 },
  { id: 'cons-3', name: 'Tritanium Armor', category: 'Construction', level: 3, cost: 400, description: '+100% hull points', effects: { hullBonus: 100 }, researched: false, researching: false, progress: 0 },
  { id: 'force-1', name: 'Class I Shield', category: 'ForceField', level: 1, cost: 50, description: 'Basic energy shield', effects: { shieldBonus: 10 }, researched: false, researching: false, progress: 0 },
  { id: 'force-2', name: 'Class III Shield', category: 'ForceField', level: 2, cost: 150, description: 'Improved shielding', effects: { shieldBonus: 30 }, researched: false, researching: false, progress: 0 },
  { id: 'force-3', name: 'Class V Shield', category: 'ForceField', level: 3, cost: 400, description: 'Advanced shields', effects: { shieldBonus: 50 }, researched: false, researching: false, progress: 0 },
  { id: 'planet-1', name: 'Controlled Environment', category: 'Planetology', level: 1, cost: 50, description: '+2 max pop', effects: { popBonus: 2 }, researched: false, researching: false, progress: 0 },
  { id: 'planet-2', name: 'Terraforming', category: 'Planetology', level: 2, cost: 150, description: 'Improve planet type', effects: { terraform: 1 }, researched: false, researching: false, progress: 0 },
  { id: 'planet-3', name: 'Advanced Terraforming', category: 'Planetology', level: 3, cost: 400, description: 'Major improvements', effects: { terraform: 2 }, researched: false, researching: false, progress: 0 },
  { id: 'prop-1', name: 'Nuclear Drive', category: 'Propulsion', level: 1, cost: 50, description: 'Speed 2 parsecs/turn', effects: { speedBonus: 2 }, researched: false, researching: false, progress: 0 },
  { id: 'prop-2', name: 'Fusion Drive', category: 'Propulsion', level: 2, cost: 150, description: 'Speed 3 parsecs/turn', effects: { speedBonus: 3 }, researched: false, researching: false, progress: 0 },
  { id: 'prop-3', name: 'Impulse Drive', category: 'Propulsion', level: 3, cost: 400, description: 'Speed 4 parsecs/turn', effects: { speedBonus: 4 }, researched: false, researching: false, progress: 0 },
  { id: 'weapon-1', name: 'Laser Cannon', category: 'Weapon', level: 1, cost: 50, description: '1-4 damage', effects: { damageBonus: 3 }, researched: false, researching: false, progress: 0 },
  { id: 'weapon-2', name: 'Ion Cannon', category: 'Weapon', level: 2, cost: 150, description: '2-8 damage', effects: { damageBonus: 6 }, researched: false, researching: false, progress: 0 },
  { id: 'weapon-3', name: 'Plasma Cannon', category: 'Weapon', level: 3, cost: 400, description: '4-16 damage', effects: { damageBonus: 12 }, researched: false, researching: false, progress: 0 },
  { id: 'weapon-4', name: 'Fusion Beam', category: 'Weapon', level: 4, cost: 900, description: '8-32 damage', effects: { damageBonus: 24 }, researched: false, researching: false, progress: 0 },
  { id: 'weapon-5', name: 'Anti-Matter Beam', category: 'Weapon', level: 5, cost: 2000, description: '16-64 damage', effects: { damageBonus: 48 }, researched: false, researching: false, progress: 0 },
];

const DEFAULT_DESIGNS: ShipDesign[] = [
  {
    id: 'scout-design',
    name: 'Scout',
    class: 'Frigate',
    role: 'Scout',
    hullPoints: 20,
    shields: 0,
    beamDefense: 20,
    missileDefense: 20,
    speed: 3,
    range: 4,
    weapons: [],
    specials: ['Scanner'],
    cost: 20,
    maintenance: 0.5,
    spaceUsed: 20,
    spaceTotal: 30,
  },
  {
    id: 'colony-design',
    name: 'Colony Ship',
    class: 'Frigate',
    role: 'Colony',
    hullPoints: 20,
    shields: 0,
    beamDefense: 10,
    missileDefense: 10,
    speed: 2,
    range: 3,
    weapons: [],
    specials: ['Colony Module'],
    cost: 100,
    maintenance: 1,
    spaceUsed: 20,
    spaceTotal: 30,
  },
  {
    id: 'fighter-design',
    name: 'Fighter',
    class: 'Frigate',
    role: 'Combat',
    hullPoints: 30,
    shields: 5,
    beamDefense: 30,
    missileDefense: 20,
    speed: 3,
    range: 3,
    weapons: [{ type: 'Laser Cannon', count: 2, damage: 3, range: 2 }],
    specials: [],
    cost: 35,
    maintenance: 0.5,
    spaceUsed: 28,
    spaceTotal: 30,
  },
  {
    id: 'destroyer-design',
    name: 'Destroyer',
    class: 'Destroyer',
    role: 'Combat',
    hullPoints: 60,
    shields: 15,
    beamDefense: 40,
    missileDefense: 30,
    speed: 3,
    range: 4,
    weapons: [{ type: 'Laser Cannon', count: 4, damage: 3, range: 2 }],
    specials: ['Battle Scanner'],
    cost: 80,
    maintenance: 2,
    spaceUsed: 60,
    spaceTotal: 80,
  },
];

const DEFAULT_LEADERS: Leader[] = [
  { id: 'leader-0', name: 'Admiral Tarsus', race: 'Human', skills: [{ name: 'Tactics', bonus: 15 }, { name: 'Leadership', bonus: 10 }], assignedTo: null, level: 1, xp: 0 },
  { id: 'leader-1', name: 'Scientist Vance', race: 'Human', skills: [{ name: 'Research', bonus: 20 }, { name: 'Computer', bonus: 10 }], assignedTo: null, level: 1, xp: 0 },
  { id: 'leader-2', name: 'Governor Mara', race: 'Human', skills: [{ name: 'Administration', bonus: 15 }, { name: 'Farming', bonus: 10 }], assignedTo: null, level: 1, xp: 0 },
];

const DEFAULT_BUILDING_TYPES: any[] = [
  { id: 'colony-base', name: 'Colony Base', size: 4, cost: 60, maintenance: 0, effects: { populationCap: 2, production: 2 }, description: 'Initial colony infrastructure. Required for all new colonies.', color: '#22c55e' },
  { id: 'hydro-farm', name: 'Hydroponic Farm', size: 1, cost: 40, maintenance: 1, effects: { food: 5 }, description: 'Produces food for colony growth.', color: '#84cc16' },
  { id: 'automated-factory', name: 'Automated Factory', size: 4, cost: 80, maintenance: 2, effects: { production: 5, factories: 1 }, description: 'Increases industrial output and factory capacity.', color: '#64748b' },
  { id: 'research-lab', name: 'Research Lab', size: 4, cost: 100, maintenance: 2, effects: { research: 5 }, description: 'Generates research points.', color: '#3b82f6' },
  { id: 'marine-barracks', name: 'Marine Barracks', size: 6, cost: 120, maintenance: 2, effects: { defense: 10 }, description: 'Defensive military structure.', color: '#ef4444' },
  { id: 'shield-generator', name: 'Planetary Shield', size: 9, cost: 200, maintenance: 3, effects: { shield: 50 }, description: 'Protects colony from orbital bombardment.', color: '#06b6d4' },
  { id: 'missile-base', name: 'Missile Base', size: 6, cost: 150, maintenance: 2, effects: { missiles: 2 }, description: 'Launches missiles at invading fleets.', color: '#f59e0b' },
  { id: 'stock-exchange', name: 'Stock Exchange', size: 4, cost: 180, maintenance: 3, effects: { income: 10 }, description: 'Boosts colony income.', color: '#eab308' },
];

export function generateGalaxy(size: 'Small' | 'Medium' | 'Large' | 'Huge' = 'Medium', numPlayers: number = 4) {
  const galaxySizes = {
    Small: { stars: 24, range: 15 },
    Medium: { stars: 48, range: 25 },
    Large: { stars: 72, range: 35 },
    Huge: { stars: 108, range: 50 },
  };

  const { stars: starCount, range } = galaxySizes[size];
  const shuffledNames = shuffle(STAR_NAMES);
  const systems: StarSystem[] = [];

  const minDist = (range * 2) / Math.sqrt(starCount) * 1.5;

  function isTooClose(x: number, y: number, z: number): boolean {
    for (const s of systems) {
      const dx = s.x - x, dy = s.y - y, dz = s.z - z;
      if (Math.sqrt(dx*dx + dy*dy + dz*dz) < minDist) return true;
    }
    return false;
  }

  for (let i = 0; i < starCount; i++) {
    let x, y, z, attempts = 0;
    do {
      x = randFloat(-range, range);
      y = randFloat(-range * 0.3, range * 0.3);
      z = randFloat(-range, range);
      attempts++;
    } while (isTooClose(x, y, z) && attempts < 50);
    systems.push(generateStarSystem(`star-${i}`, shuffledNames[i] || `System-${i}`, x, y, z));
  }

  const homeCandidates = systems.filter(s =>
    s.planets.some(p => p.type === 'Terran' || p.type === 'Gaia')
  );
  const shuffledCandidates = shuffle(homeCandidates);
  const numEmpires = Math.min(numPlayers, 8, shuffledCandidates.length);

  const empires: Empire[] = [];
  for (let i = 0; i < numEmpires; i++) {
    const homeSystem = shuffledCandidates[i];
    const race = RACES[i];
    const homePlanet = homeSystem.planets.find(p => p.type === 'Terran' || p.type === 'Gaia')!;

    const empireId = `empire-${i}`;
    homePlanet.owner = empireId;
    homePlanet.population = homePlanet.maxPopulation;
    homePlanet.factories = Math.floor(homePlanet.maxPopulation * 0.5);
    homePlanet.buildings = [{ id: `b-${Date.now()}-${i}`, typeId: 'colony-base', x: Math.floor(homePlanet.gridCols / 2) - 1, y: Math.floor(homePlanet.gridRows / 2) - 1 }];
    homeSystem.owner = empireId;

    // Initialize fog-of-war and scan drone for home world
    const exploredMap = Array.from({length: 128}, () => Array(128).fill(false));
    const baseX = homePlanet.buildings[0].x;
    const baseY = homePlanet.buildings[0].y;
    // Reveal initial 5-cell radius around colony base
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        if (dx*dx + dy*dy <= 25) {
          const rx = baseX + dx, ry = baseY + dy;
          if (rx >= 0 && rx < 128 && ry >= 0 && ry < 128) exploredMap[ry][rx] = true;
        }
      }
    }
    homePlanet.exploredMap = exploredMap;
    homePlanet.scanDrone = {
      x: baseX, y: baseY,
      pathStep: 0, cycleCount: 0, range: 5, active: true,
    };

    const personalities = ['Agressive', 'Pacifist', 'Expansionist', 'Technologist', 'Industrialist'] as const;
    const governments = ['Dictatorship', 'Democracy', 'Feudal', 'Confederation', 'Unification'] as const;

    empires.push({
      id: empireId,
      name: `${race} Empire`,
      race: race as string,
      color: EMPIRE_COLORS[i],
      credits: 100,
      bcPerTurn: homePlanet.population,
      researchPoints: homePlanet.population,
      planets: [homePlanet.id],
      ships: [],
      technologies: [],
      shipDesigns: ['scout-design', 'colony-design', 'fighter-design'],
      leaders: i === 0 ? ['leader-0', 'leader-1', 'leader-2'] : [],
      relations: {},
      personality: personalities[i % personalities.length],
      government: governments[i % governments.length],
      taxRate: 20,
      spying: 0,
    });
  }

  return {
    systems,
    empires,
    technologies: [...TECH_TREES],
    shipDesigns: [...DEFAULT_DESIGNS],
    leaders: [...DEFAULT_LEADERS],
    buildingTypes: [...DEFAULT_BUILDING_TYPES],
  };
}
