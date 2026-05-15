import * as THREE from 'three';
import { Planet, Ship, StarSystem } from './types';
import { PILOT_SCALE, galaxyToLocal } from './pilot-physics';

export function findNearestSystem(
  systems: StarSystem[],
  x: number,
  y: number,
  z: number
): StarSystem | null {
  let best: StarSystem | null = null;
  let bestDist = Infinity;
  for (const sys of systems) {
    const dx = sys.x - x;
    const dy = sys.y - y;
    const dz = sys.z - z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < bestDist) {
      bestDist = d;
      best = sys;
    }
  }
  return best;
}

export function getHostSystemLocalPosition(
  system: StarSystem,
  origin: { x: number; y: number; z: number }
) {
  return galaxyToLocal({ x: system.x, y: system.y, z: system.z }, origin);
}

/** Sun at origin when pilot localOrigin is the host star (system-centered space). */
export function getSunLocalPosition(
  system: StarSystem | null,
  _origin: { x: number; y: number; z: number }
): THREE.Vector3 {
  if (!system) return new THREE.Vector3(0, 0, -600);
  return new THREE.Vector3(0, 0, 0);
}

/** Galaxy origin for pilot mode: host star position (ship exits via localToGalaxy). */
export function getPilotLocalOrigin(system: StarSystem | null, ship: Ship) {
  if (!system) return { x: ship.x, y: ship.y, z: ship.z };
  return { x: system.x, y: system.y, z: system.z };
}

/** Visual sun sphere radius in pilot space (see PilotEnvironment). */
export const SUN_VISUAL_RADIUS = 140;

/** Minimum horizontal distance from sun center for ship spawn. */
export const MIN_SPAWN_DISTANCE_FROM_SUN = SUN_VISUAL_RADIUS + 180;

export function planetOrbitRadius(planetIndex: number, systemSize = 1): number {
  return (2600 + planetIndex * 1100) * systemSize;
}

/** Fixed world position — planets do not move in pilot view. */
export function planetStaticWorldPosition(
  data: PlanetRenderData,
  out = new THREE.Vector3()
): THREE.Vector3 {
  out.set(data.localPosition[0], data.localPosition[1], data.localPosition[2]);
  return out;
}

export function planetRadiusForIndex(
  planet: Planet,
  index: number,
  homePlanetIndex: number
): number {
  const sizeMult = { Tiny: 0.6, Small: 0.85, Medium: 1, Large: 1.25, Huge: 1.5 }[planet.size] || 1;
  if (index === homePlanetIndex) return 72 * sizeMult;
  return 9 * sizeMult;
}

export interface PilotPlanetFrame {
  worldCenter: THREE.Vector3;
  orbitRadius: number;
  orbitAltitude: number;
}

export function buildPilotPlanetFrame(home: PlanetRenderData): PilotPlanetFrame {
  const worldCenter = planetStaticWorldPosition(home);
  const orbitAltitude = home.radius + 22;
  const orbitRadius = home.radius * 1.22 + 32;
  return { worldCenter, orbitRadius, orbitAltitude };
}

export function computePilotSpawnOrbitLocal(home: PlanetRenderData): THREE.Vector3 {
  const frame = buildPilotPlanetFrame(home);
  const a = home.orbitAngle + 0.5;
  return new THREE.Vector3(
    Math.cos(a) * frame.orbitRadius,
    frame.orbitAltitude,
    Math.sin(a) * frame.orbitRadius
  );
}

export function pilotLocalToWorld(
  local: THREE.Vector3,
  frame: PilotPlanetFrame,
  out = new THREE.Vector3()
): THREE.Vector3 {
  return out.copy(frame.worldCenter).add(local);
}

export function pilotWorldToLocal(
  world: THREE.Vector3,
  frame: PilotPlanetFrame,
  out = new THREE.Vector3()
): THREE.Vector3 {
  return out.copy(world).sub(frame.worldCenter);
}

/** Gentle station-keep on the orbit ring (planet-local space). */
export function applyStablePlanetOrbitLock(
  localPos: THREE.Vector3,
  frame: PilotPlanetFrame,
  strength = 0.04
): void {
  const horiz = Math.hypot(localPos.x, localPos.z);
  const nx = horiz > 1e-4 ? localPos.x / horiz : Math.cos(0.65);
  const nz = horiz > 1e-4 ? localPos.z / horiz : Math.sin(0.65);
  _orbitTarget.set(nx * frame.orbitRadius, frame.orbitAltitude, nz * frame.orbitRadius);
  localPos.lerp(_orbitTarget, Math.min(strength, 0.08));
}

/** After mining (or manual drift), station-keep at the ship's current slot instead of spawn ring. */
export function reanchorPlanetOrbitLock(
  localPos: THREE.Vector3,
  frame: PilotPlanetFrame
): void {
  const horiz = Math.hypot(localPos.x, localPos.z);
  if (horiz > 1e-4) frame.orbitRadius = horiz;
  frame.orbitAltitude = localPos.y;
}

const _orbitTarget = new THREE.Vector3();
const _shipWorldScratch = new THREE.Vector3();

export function getShipWorldPosition(
  localPos: THREE.Vector3,
  planetFrame: PilotPlanetFrame | null,
  out = _shipWorldScratch
): THREE.Vector3 {
  if (!planetFrame) return out.copy(localPos);
  return pilotLocalToWorld(localPos, planetFrame, out);
}

/** Index of the ship's homeworld in the host system, else nearest orbital slot. */
export function findHomePlanetIndex(system: StarSystem, ship: Ship): number {
  const owned = system.planets
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.owner === ship.owner);
  if (owned.length > 0) {
    owned.sort((a, b) => a.p.orbit - b.p.orbit);
    return owned[0].i;
  }
  return 0;
}

function clampSpawnClearOfSun(spawn: THREE.Vector3): THREE.Vector3 {
  const horiz = Math.hypot(spawn.x, spawn.z);
  if (horiz >= MIN_SPAWN_DISTANCE_FROM_SUN) return spawn;
  if (horiz < 1) {
    spawn.set(MIN_SPAWN_DISTANCE_FROM_SUN, Math.max(spawn.y, 80), 0);
    return spawn;
  }
  const s = MIN_SPAWN_DISTANCE_FROM_SUN / horiz;
  spawn.x *= s;
  spawn.z *= s;
  return spawn;
}

export function computePilotSpawnPosition(
  system: StarSystem,
  ship: Ship,
  origin: { x: number; y: number; z: number }
): THREE.Vector3 {
  const planets = buildPlanetRenderList(system, origin, findHomePlanetIndex(system, ship));
  const homeIdx = findHomePlanetIndex(system, ship);
  const home = planets[homeIdx] ?? planets[0];
  if (!home) return new THREE.Vector3(0, 120, 320);
  return computePilotSpawnOrbitLocal(home);
}

export function getPilotSessionPlanetData(
  system: StarSystem,
  ship: Ship,
  origin: { x: number; y: number; z: number }
) {
  const homeIdx = findHomePlanetIndex(system, ship);
  const planets = buildPlanetRenderList(system, origin, homeIdx);
  const home = planets[homeIdx] ?? planets[0];
  if (!home) return null;
  const spawnLocal = computePilotSpawnOrbitLocal(home);
  const world = planetStaticWorldPosition(home);
  return {
    homePlanetIndex: homeIdx,
    homePlanetWorld: [world.x, world.y, world.z] as [number, number, number],
    spawnLocal: [spawnLocal.x, spawnLocal.y, spawnLocal.z] as [number, number, number],
    planetFrame: buildPilotPlanetFrame(home),
  };
}

export interface PlanetRenderData {
  planet: Planet;
  orbitIndex: number;
  localPosition: [number, number, number];
  orbitAngle: number;
  orbitRadius: number;
  color: string;
  radius: number;
}

const PLANET_COLORS: Record<string, string> = {
  Toxic: '#6b7280',
  Radiated: '#a855f7',
  Barren: '#9ca3af',
  Desert: '#d97706',
  Tundra: '#93c5fd',
  Ocean: '#2563eb',
  Terran: '#22c55e',
  Gaia: '#4ade80',
};

export function buildPlanetRenderList(
  system: StarSystem,
  origin: { x: number; y: number; z: number },
  homePlanetIndex = 0
): PlanetRenderData[] {
  const list: PlanetRenderData[] = [];
  const sysSize = system.size || 1;

  system.planets.forEach((planet, i) => {
    const angle = (i / Math.max(system.planets.length, 1)) * Math.PI * 2 + 0.35;
    const orbitR = planetOrbitRadius(i, sysSize);
    const radius = planetRadiusForIndex(planet, i, homePlanetIndex);

    list.push({
      planet,
      orbitIndex: i,
      localPosition: [Math.cos(angle) * orbitR, 0, Math.sin(angle) * orbitR],
      orbitAngle: angle,
      orbitRadius: orbitR,
      color: PLANET_COLORS[planet.type] || '#44aa88',
      radius,
    });
  });

  return list;
}

export function getNeighborShips(
  ships: Ship[],
  pilotedShipId: string,
  origin: { x: number; y: number; z: number },
  maxGalaxyDist = 12
): { ship: Ship; localPos: [number, number, number] }[] {
  const out: { ship: Ship; localPos: [number, number, number] }[] = [];
  const maxSq = maxGalaxyDist * maxGalaxyDist;

  for (const ship of ships) {
    if (ship.id === pilotedShipId) continue;
    const dx = ship.x - origin.x;
    const dy = ship.y - origin.y;
    const dz = ship.z - origin.z;
    if (dx * dx + dy * dy + dz * dz > maxSq) continue;
    const v = galaxyToLocal(ship, origin);
    out.push({ ship, localPos: [v.x, v.y, v.z] });
  }
  return out;
}

/** Seeded PRNG for asteroid field stability */
export function seededRandom(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function hashSeed(...parts: (string | number)[]): number {
  let h = 0;
  const str = parts.join('|');
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h) || 1;
}

export interface AsteroidInstance {
  id: number;
  orbitRadius: number;
  orbitAngle: number;
  /** Radians per second around the sun. */
  orbitSpeed: number;
  orbitYOffset: number;
  scale: number;
  rotation: [number, number, number];
  spin: [number, number, number];
}

export const ASTEROID_BELT_INNER = 4200;
export const ASTEROID_BELT_OUTER = 5800;
export const MINING_RANGE = 18;
/** Stand-off distance while harvesting (must stay < MINING_RANGE). */
export const MINING_ORBIT_RADIUS = 11;
export const MINING_ORBIT_ANGULAR_SPEED = 0.4;
export const MINING_ORBIT_VERTICAL_OFFSET = 1.6;

const _miningDesired = new THREE.Vector3();

export type MiningAsteroidRef =
  | { kind: 'belt'; index: number }
  | { kind: 'companion'; planetIndex: number; index: number };

export interface CompanionAsteroidInstance {
  id: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  orbitYOffset: number;
  scale: number;
  rotation: [number, number, number];
  spin: [number, number, number];
}

/** Spawn ring anchor — companion rocks orbit here so mining works right after pilot entry. */
export interface CompanionSpawnAnchor {
  radius: number;
  altitude: number;
  angle: number;
}

export function generatePlanetCompanionAsteroids(
  seed: number,
  planetIndex: number,
  count = 12,
  anchor?: CompanionSpawnAnchor
): CompanionAsteroidInstance[] {
  const rand = seededRandom(seed + planetIndex * 997);
  const out: CompanionAsteroidInstance[] = [];
  const baseR = anchor?.radius ?? 14;
  const baseY = anchor?.altitude ?? 12;
  const baseA = anchor?.angle ?? 0;

  for (let i = 0; i < count; i++) {
    // Cluster on the same ring as the ship spawn (within MINING_RANGE).
    const orbitRadius = baseR + (rand() - 0.5) * 12;
    const orbitAngle = baseA + (i / Math.max(count, 1)) * 0.4 - 0.2 + (rand() - 0.5) * 0.12;
    out.push({
      id: i,
      orbitRadius,
      orbitAngle,
      orbitSpeed: 0,
      orbitYOffset: baseY + (rand() - 0.5) * 10,
      scale: 0.65 + rand() * 1.25,
      rotation: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
      spin: [(rand() - 0.5) * 0.4, (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.3],
    });
  }
  return out;
}

/**
 * Lock ship on a slow circle around a static asteroid; returns updated orbit angle.
 * Mutates localPos and velocity. outAimDir points from ship toward asteroid (for nose aim).
 */
export function applyAsteroidMiningOrbit(
  localPos: THREE.Vector3,
  velocity: THREE.Vector3,
  targetLocal: THREE.Vector3,
  orbitAngle: number,
  standoffRadius: number,
  verticalOffset: number,
  dt: number,
  outAimDir = new THREE.Vector3()
): number {
  const nextAngle = orbitAngle + MINING_ORBIT_ANGULAR_SPEED * dt;
  const r = Math.max(3.5, standoffRadius);

  _miningDesired.set(
    targetLocal.x + Math.cos(nextAngle) * r,
    targetLocal.y + verticalOffset,
    targetLocal.z + Math.sin(nextAngle) * r
  );

  const gap = localPos.distanceTo(_miningDesired);
  const snapT = 1 - Math.exp(-(gap > 2 ? 2.2 : 5) * dt);
  localPos.lerp(_miningDesired, snapT);

  const tangentX = -Math.sin(nextAngle);
  const tangentZ = Math.cos(nextAngle);
  const tangentialSpeed = r * MINING_ORBIT_ANGULAR_SPEED;

  velocity.set(
    tangentX * tangentialSpeed,
    (targetLocal.y + verticalOffset - localPos.y) * 2.5,
    tangentZ * tangentialSpeed
  );

  outAimDir.subVectors(targetLocal, localPos);
  if (outAimDir.lengthSq() < 1e-8) {
    outAimDir.set(0, 0, -1);
  } else {
    outAimDir.normalize();
  }

  return nextAngle;
}

export function companionLocalPosition(
  asteroid: CompanionAsteroidInstance,
  _time = 0,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const a = asteroid.orbitAngle;
  out.set(
    Math.cos(a) * asteroid.orbitRadius,
    asteroid.orbitYOffset,
    Math.sin(a) * asteroid.orbitRadius
  );
  return out;
}

export function generateAsteroidBelt(
  seed: number,
  count = 240
): AsteroidInstance[] {
  const rand = seededRandom(seed);
  const asteroids: AsteroidInstance[] = [];
  for (let i = 0; i < count; i++) {
    const t = rand();
    const orbitRadius = ASTEROID_BELT_INNER + t * (ASTEROID_BELT_OUTER - ASTEROID_BELT_INNER);
    const orbitAngle = rand() * Math.PI * 2;
    asteroids.push({
      id: i,
      orbitRadius,
      orbitAngle,
      orbitSpeed: 0,
      orbitYOffset: (rand() - 0.5) * 8,
      scale: 0.45 + rand() * 2.2,
      rotation: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
      spin: [(rand() - 0.5) * 0.35, (rand() - 0.5) * 0.4, (rand() - 0.5) * 0.25],
    });
  }
  return asteroids;
}

export function asteroidWorldPosition(
  sun: THREE.Vector3,
  asteroid: AsteroidInstance,
  _time = 0,
  out = new THREE.Vector3()
): THREE.Vector3 {
  const a = asteroid.orbitAngle;
  out.set(
    sun.x + Math.cos(a) * asteroid.orbitRadius,
    sun.y + asteroid.orbitYOffset,
    sun.z + Math.sin(a) * asteroid.orbitRadius
  );
  return out;
}

export function bakePlanetTexture(planet: Planet, size = 128): string | null {
  if (!planet.gridMap || planet.gridMap.length === 0) return null;
  const rows = planet.gridMap.length;
  const cols = planet.gridMap[0]?.length || rows;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const colors: Record<number, string> = {
    0: '#1a3a5c',
    1: '#2d5a27',
    2: '#c2a060',
    3: '#5a4a3a',
  };

  const cellW = size / cols;
  const cellH = size / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const t = planet.gridMap[y][x];
      ctx.fillStyle = colors[t] ?? '#333';
      ctx.fillRect(x * cellW, y * cellH, cellW + 1, cellH + 1);
    }
  }
  return canvas.toDataURL();
}
