/* eslint-disable @typescript-eslint/no-explicit-any */
// src/lib/store.ts

import { create } from 'zustand';
import {
  GameState,
  Empire,
  StarSystem,
  Ship,
  ShipDesign,
  Leader,
  Technology,
  Planet,
  Toast,
  LabSpecialization,
  PilotExitSnapshot,
} from './types';
import { generateGalaxy } from './generate';
import { generateSpiralPath, revealAround } from './scan-drone';
import { processPlanetTurn, previewPlanetOutput } from './economy';
import { createRealtimeActions } from './store-realtime-actions';

const COLORS = ['#00aaff', '#ff6600', '#00cc00', '#ff00ff'];
const RACES = ['Human', 'Meklar', 'Psilon', 'Silicoid'];
const GOVERNMENTS = ['Dictatorship', 'Democracy', 'Feudal', 'Confederation'] as const;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function normalizeSpending(eco: number, ind: number, res: number): [number, number, number] {
  const total = eco + ind + res;
  if (total <= 100) return [Math.max(0, eco), Math.max(0, ind), Math.max(0, res)];
  const scale = 100 / total;
  return [
    Math.max(0, Math.round(eco * scale)),
    Math.max(0, Math.round(ind * scale)),
    Math.max(0, Math.round(res * scale)),
  ];
}

type GameStore = GameState & {
  setScreen: (screen: GameState['screen']) => void;
  selectSystem: (id: string | null) => void;
  selectPlanet: (id: string | null) => void;
  selectShip: (id: string | null) => void;
  toggleSelectShip: (id: string, multi?: boolean) => void;
  deselectAllShips: () => void;
  setViewedSystem: (id: string | null) => void;
  enterPlanetView: (planetId: string) => void;
  exitPlanetView: () => void;
  nextTurn: () => void;
  startGame: (galaxySize: GameState['galaxySize'], difficulty: GameState['difficulty'], aiCount: number) => void;
  setPlanetSpending: (planetId: string, eco: number, ind: number, res: number) => void;
  previewPlanetSpending: (planetId: string, eco: number, ind: number, res: number) => any;
  setZoom: (zoom: number) => void;
  setCameraTarget: (target: [number, number, number]) => void;
  toggleGrid: () => void;
  toggleRange: () => void;
  toggleNames: () => void;
  toggleTradeRoutes: () => void;
  buildShip: (planetId: string, designId: string) => void;
  setShipDestination: (shipId: string, systemId: string | null) => void;
  setShipDestinations: (shipIds: string[], systemId: string) => void;
  colonizePlanet: (shipId: string, planetId: string) => void;
  queueBuilding: (planetId: string, buildingTypeId: string, x: number, y: number) => void;
  cancelBuilding: (planetId: string, queueItemId: string) => void;
  addToast: (message: string, type?: Toast['type'], duration?: number) => void;
  removeToast: (id: string) => void;
  tickEconomy: (dt: number) => void;
  tickResearch: (dt: number) => void;
  tickBuildings: (dt: number) => void;
  startBuilding: (planetId: string, buildingTypeId: string, x: number, y: number) => boolean;
  cancelBuild: (planetId: string, buildId: string) => void;
  pauseBuild: (planetId: string, buildId: string) => void;
  startResearch: (techId: string) => void;
  cancelResearch: (techId: string) => void;
  advanceScanDroneStep: (planetId: string) => void;
  revealFogAt: (planetId: string, x: number, y: number) => void;
  buyScanDrone: (planetId: string) => void;
  setLabSpecialization: (planetId: string, spec: LabSpecialization) => void;
  upgradeLab: (planetId: string) => void;
  hireBiologist: (planetId: string) => void;
  hirePhysicist: (planetId: string) => void;
  sendBiologistToGather: (planetId: string, biologistId: string) => void;
  recallBiologist: (planetId: string, biologistId: string) => void;
  sendBiologistToStudy: (planetId: string, biologistId: string, creatureId: string) => void;
  updateStudyProgress: (planetId: string, biologistId: string, creatureId: string, progress: number) => void;
  completeStudy: (planetId: string, biologistId: string, creatureId: string) => void;
  beginCreatureFieldStudy: (planetId: string, biologistId: string, creatureId: string) => void;
  normalizeLabCodex: (planetId: string) => void;
  startMixing: (
    planetId: string,
    parentTypeA: string,
    parentTypeB: string,
    physicistId: string
  ) => { ok: boolean; lethal?: boolean; reason?: string };
  cancelMixing: (planetId: string, jobId: string) => void;
  releaseHybridToWild: (planetId: string, hybridId: string) => void;
  deployHybrid: (planetId: string, hybridId: string, slot: string) => void;
  vaultHybrid: (planetId: string, hybridId: string) => void;
  isShipDesignAvailable: (designId: string) => boolean;
  getAvailableShipDesigns: () => ShipDesign[];
  isFeatureUnlocked: (featureId: string) => boolean;
  saveGame: () => string | null;
  loadGame: (json: string) => boolean;
  enterPilotMode: (shipId: string) => boolean;
  exitPilotMode: (snapshot?: PilotExitSnapshot) => void;
};

export const useGameStore = create<GameStore>((set, get) => ({
  // ---- Base State ----
  turn: 0,
  screen: 'main-menu',
  selectedSystem: null,
  selectedPlanet: null,
  selectedShip: null,
  selectedShips: [],
  discoveredSystems: [],
  discoveredPlanets: [],
  viewedSystem: null,
  galaxySize: 'Medium',
  difficulty: 'Normal',
  gameStarted: false,
  systems: [],
  empires: [],
  ships: [],
  technologies: [],
  shipDesigns: [],
  leaders: [],
  playerId: '',
  zoom: 50,
  cameraTarget: [0, 0, 0],
  showGrid: true,
  showRange: false,
  showNames: true,
  showTradeRoutes: false,
  buildingTypes: [],
  toasts: [],

  addToast: (message, type = 'info', duration = 4000) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      toasts: [...state.toasts, { id, message, type, duration }],
    }));
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  // ---- UI Actions ----
  setScreen: (screen) => set({ screen }),
  selectSystem: (id) => set({ selectedSystem: id, selectedPlanet: null, screen: 'galaxy' }),
  selectPlanet: (id) => set({ selectedPlanet: id }),
  selectShip: (id) => set({ selectedShip: id }),
  setZoom: (zoom) => set({ zoom }),
  setCameraTarget: (cameraTarget) => set({ cameraTarget }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleRange: () => set((s) => ({ showRange: !s.showRange })),
  toggleNames: () => set((s) => ({ showNames: !s.showNames })),
  toggleTradeRoutes: () => set((s) => ({ showTradeRoutes: !s.showTradeRoutes })),

  // ---- Ship Selection ----
  toggleSelectShip: (id, multi) => {
    set((state) => {
      const exists = state.selectedShips.includes(id);
      if (multi) {
        const newSelected = exists
          ? state.selectedShips.filter((s) => s !== id)
          : [...state.selectedShips, id];
        return { selectedShips: newSelected, selectedShip: newSelected.length ? newSelected[newSelected.length - 1] : null };
      }
      const newSelected = exists ? [] : [id];
      return { selectedShips: newSelected, selectedShip: newSelected.length ? newSelected[0] : null };
    });
  },
  deselectAllShips: () => set({ selectedShips: [], selectedShip: null }),
  setViewedSystem: (id) => set({ viewedSystem: id }),
  enterPlanetView: (planetId) => set({ selectedPlanet: planetId, screen: 'planet-view' }),
  exitPlanetView: () => set({ screen: 'galaxy', selectedPlanet: null }),

  // ---- Colony Actions ----
  setPlanetSpending: (planetId, eco, ind, res) => {
    const [e, i, r] = normalizeSpending(eco, ind, res);
    set((state) => ({
      systems: state.systems.map((sys) => ({
        ...sys,
        planets: sys.planets.map((p) =>
          p.id === planetId ? { ...p, ecoSpending: e, indSpending: i, resSpending: r } : p
        ),
      })),
    }));
  },

  previewPlanetSpending: (planetId, eco, ind, res) => {
    const state = get();
    for (const sys of state.systems) {
      const planet = sys.planets.find((p) => p.id === planetId);
      if (planet) {
        const [e, i, r] = normalizeSpending(eco, ind, res);
        return previewPlanetOutput(planet, e, i, r);
      }
    }
    return null;
  },

  // ---- Build Ship ----
  buildShip: (planetId, designId) => {
    const state = get();
    const design = state.shipDesigns.find((d: any) => d.id === designId);
    if (!design) return;
    set((state) => ({
      systems: state.systems.map((sys) => ({
        ...sys,
        planets: sys.planets.map((p) =>
          p.id === planetId
            ? {
                ...p,
                buildQueue: [
                  ...p.buildQueue,
                  {
                    id: `bq-${Date.now()}`,
                    designId,
                    turnsRemaining: Math.max(1, Math.ceil(design.cost / Math.max(p.production || 1, 0.1))),
                    totalTurns: Math.max(1, Math.ceil(design.cost / Math.max(p.production || 1, 0.1))),
                    bcInvested: 0,
                    bcTotal: design.cost,
                  },
                ],
              }
            : p
        ),
      })),
    }));
  },

  // ---- Fleet Movement ----
  setShipDestination: (shipId, systemId) => {
    set((state) => ({
      ships: state.ships.map((ship) => {
        if (ship.id !== shipId) return ship;
        if (!systemId) return { ...ship, destination: null, eta: 0, status: 'idle' as const };
        const target = state.systems.find((s) => s.id === systemId);
        const design = state.shipDesigns.find((d: any) => d.id === ship.designId);
        const speed = design?.speed || 3;
        if (!target) return ship;
        const dx = target.x - ship.x;
        const dy = target.y - ship.y;
        const dz = target.z - ship.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const eta = Math.ceil(dist / speed);
        return { ...ship, destination: systemId, eta, status: 'moving' as const };
      }),
    }));
  },

  setShipDestinations: (shipIds, systemId) => {
    set((state) => {
      const target = state.systems.find((s) => s.id === systemId);
      if (!target) return state;
      return {
        ships: state.ships.map((ship) => {
          if (!shipIds.includes(ship.id)) return ship;
          const design = state.shipDesigns.find((d: any) => d.id === ship.designId);
          const speed = design?.speed || 3;
          const dx = target.x - ship.x;
          const dy = target.y - ship.y;
          const dz = target.z - ship.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const eta = Math.ceil(dist / speed);
          return { ...ship, destination: systemId, eta, status: 'moving' as const };
        }),
      };
    });
  },

  // ---- Colonization ----
  colonizePlanet: (shipId, planetId) => {
    const state = get();
    const ship = state.ships.find((s) => s.id === shipId);
    if (!ship) return;
    const design = state.shipDesigns.find((d: any) => d.id === ship.designId);
    if (!design || design.role !== 'Colony') return;

    set((state) => {
      // Remove colonizer ship, assign planet to ship owner
      const filteredShips = state.ships.filter((s) => s.id !== shipId);
      const newSystems = state.systems.map((sys) => ({
        ...sys,
        planets: sys.planets.map((p) => {
          if (p.id !== planetId) return p;
          const cols = p.gridCols || 20;
          const rows = p.gridRows || 20;
          const cx = Math.floor(cols / 2) - 1;
          const cy = Math.floor(rows / 2) - 1;
          const exploredMap: boolean[][] = Array.from({length: 128}, () => Array(128).fill(false));
          revealAround(exploredMap, cx, cy, 5);
          return {
            ...p,
            owner: ship.owner,
            population: 1,
            factories: 0,
            exploredMap,
            scanDrone: { x: cx, y: cy, pathStep: 0, cycleCount: 0, range: 5, active: true },
            buildings: [
              ...(p.buildings || []),
              {
                id: `bld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                typeId: 'colony-base',
                x: cx,
                y: cy,
              },
            ],
          };
        }),
        owner: sys.planets.some((p) => p.id === planetId) ? ship.owner : sys.owner,
      }));
      const newEmpires = state.empires.map((e: any) =>
        e.id === ship.owner ? { ...e, planets: [...e.planets, planetId], ships: e.ships.filter((sid: string) => sid !== shipId) } : e
      );
      return { ships: filteredShips, systems: newSystems, empires: newEmpires };
    });
  },

  // ---- Building Construction ----
  queueBuilding: (planetId, buildingTypeId, x, y) => {
    set((state) => ({
      systems: state.systems.map((sys) => ({
        ...sys,
        planets: sys.planets.map((p) => {
          if (p.id !== planetId) return p;
          const bt = state.buildingTypes?.find((b: any) => b.id === buildingTypeId);
          const cost = bt?.cost || 60;
          const turns = Math.max(1, Math.ceil(cost / Math.max(p.production || 1, 0.1)));
          return {
            ...p,
            planetBuildQueue: [
              ...(p.planetBuildQueue || []),
              {
                id: `pbq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                buildingTypeId,
                targetX: x,
                targetY: y,
                turnsRemaining: turns,
                totalTurns: turns,
                bcInvested: 0,
                bcTotal: cost,
              },
            ],
          };
        }),
      })),
    }));
  },

  cancelBuilding: (planetId, queueItemId) => {
    set((state) => ({
      systems: state.systems.map((sys) => ({
        ...sys,
        planets: sys.planets.map((p) =>
          p.id === planetId
            ? { ...p, planetBuildQueue: (p.planetBuildQueue || []).filter((q: any) => q.id !== queueItemId) }
            : p
        ),
      })),
    }));
  },

  // ---- Next Turn ----
  nextTurn: () => {
    const state = get();
    const newShipsSpawned: Ship[] = [];
    const newSystems = state.systems.map((sys) => ({
      ...sys,
      planets: sys.planets.map((planet) => {
        if (!planet.owner) return planet;
        const p = { ...planet };
        const result = processPlanetTurn(p);
        // process build queue with updated production
        const newQueue = p.buildQueue ? [...p.buildQueue] : [];
        if (newQueue.length > 0) {
          const first = { ...newQueue[0] };
          const prodPerTurn = p.production || 0;
          first.bcInvested += prodPerTurn;
          first.bcInvested = Math.round(first.bcInvested * 10) / 10;
          if (first.bcInvested >= first.bcTotal) {
            const design = state.shipDesigns.find((d: any) => d.id === first.designId);
            if (design) {
              const ownerEmp = state.empires.find((e: any) => e.id === planet.owner);
              if (ownerEmp) {
                const newShip: Ship = {
                  id: `ship-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                  designId: design.id,
                  owner: planet.owner,
                  name: `${design.name} ${ownerEmp.ships.length + 1 + newShipsSpawned.length}`,
                  x: sys.x,
                  y: sys.y,
                  z: sys.z,
                  destination: null,
                  eta: 0,
                  hp: design.hullPoints,
                  maxHp: design.hullPoints,
                  shields: design.shields,
                  maxShields: design.shields,
                  experience: 0,
                  status: 'idle',
                };
                newShipsSpawned.push(newShip);
              }
            }
            newQueue.shift();
          } else {
            newQueue[0] = first;
          }
        }
        // process planet building queue
        const newPlanetQueue = p.planetBuildQueue ? [...p.planetBuildQueue] : [];
        if (newPlanetQueue.length > 0) {
          const firstBuilding = { ...newPlanetQueue[0] };
          const prodPerTurn = p.production || 0;
          firstBuilding.bcInvested += prodPerTurn;
          firstBuilding.bcInvested = Math.round(firstBuilding.bcInvested * 10) / 10;
          if (firstBuilding.bcInvested >= firstBuilding.bcTotal) {
            const btype = state.buildingTypes.find((b: any) => b.id === firstBuilding.buildingTypeId);
            if (btype) {
              p.buildings = [
                ...(p.buildings || []),
                {
                  id: `bld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  typeId: firstBuilding.buildingTypeId,
                  x: firstBuilding.targetX,
                  y: firstBuilding.targetY,
                },
              ];
            }
            newPlanetQueue.shift();
          } else {
            newPlanetQueue[0] = firstBuilding;
          }
        }
        p.planetBuildQueue = newPlanetQueue;
        p.buildQueue = newQueue;
        // Advance scan drone each turn for owned planets
        if (p.owner && p.scanDrone && p.exploredMap) {
          const sd = p.scanDrone;
          const spiral = generateSpiralPath(sd.x, sd.y);
          sd.pathStep++;
          if (sd.pathStep >= spiral.length) {
            sd.pathStep = 0;
            sd.cycleCount++;
          }
          const pos = spiral[sd.pathStep];
          sd.x = pos.x;
          sd.y = pos.y;
          revealAround(p.exploredMap, sd.x, sd.y, sd.range);
        }
        return p;
      }),
    }));

    // Move ships
    const arrivedSystemIds = new Set<string>();
    const arrivedShipsAtSystem = new Map<string, string[]>(); // systemId -> shipIds
    const newShips = state.ships.map((ship) => {
      if (ship.status !== 'moving' || !ship.destination) return ship;
      const target = state.systems.find((s) => s.id === ship.destination);
      if (!target) return { ...ship, status: 'idle', destination: null, eta: 0 };
      const design = state.shipDesigns.find((d: any) => d.id === ship.designId);
      const speed = design?.speed || 3;
      const dx = target.x - ship.x;
      const dy = target.y - ship.y;
      const dz = target.z - ship.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist <= speed) {
        if (!arrivedShipsAtSystem.has(target.id)) arrivedShipsAtSystem.set(target.id, []);
        arrivedShipsAtSystem.get(target.id)!.push(ship.id);
        arrivedSystemIds.add(target.id);
        return { ...ship, x: target.x, y: target.y, z: target.z, status: 'idle' as const, destination: null, eta: 0 };
      }
      const ratio = speed / dist;
      return {
        ...ship,
        x: ship.x + dx * ratio,
        y: ship.y + dy * ratio,
        z: ship.z + dz * ratio,
        eta: Math.ceil((dist - speed) / speed),
      };
    });

    // Discover systems and planets on arrival
    const newDiscoveredSystems = [...state.discoveredSystems];
    const newDiscoveredPlanets = [...state.discoveredPlanets];
    for (const sysId of Array.from(arrivedSystemIds)) {
      if (!newDiscoveredSystems.includes(sysId)) newDiscoveredSystems.push(sysId);
      const sys = newSystems.find((s) => s.id === sysId);
      if (sys) {
        for (const planet of sys.planets) {
          if (!newDiscoveredPlanets.includes(planet.id)) newDiscoveredPlanets.push(planet.id);
        }
      }
    }

    // Recalc empire totals
    const newEmpires = state.empires.map((emp: any) => {
      let income = 0;
      let research = 0;
      for (const pid of emp.planets) {
        for (const sys of newSystems) {
          const p = sys.planets.find((pl: any) => pl.id === pid);
          if (p) {
            const richMult = { 'Ultra Poor': 0.5, Poor: 1.0, Abundant: 1.5, Rich: 2.0, 'Ultra Rich': 3.0 }[p.richness] || 1;
            income += p.population * richMult * 2 + p.factories * richMult * 0.5;
            research += p.population * (p.resSpending / 100) * richMult;
          }
        }
      }
      return { ...emp, bcPerTurn: Math.round(income * 10) / 10, researchPoints: Math.round(research * 10) / 10, credits: Math.round((emp.credits + income) * 10) / 10 };
    });

    set({
      turn: state.turn + 1,
      systems: newSystems,
      ships: [...newShips, ...newShipsSpawned] as any,
      empires: newEmpires as any,
      discoveredSystems: newDiscoveredSystems,
      discoveredPlanets: newDiscoveredPlanets,
      viewedSystem: arrivedSystemIds.size > 0 ? Array.from(arrivedSystemIds)[0] : state.viewedSystem,
    });
  },

  // ---- Start Game ----
  startGame: (galaxySize, difficulty, aiCount) => {
    const { systems: generatedSystems, empires: genEmpires, technologies, shipDesigns, leaders, buildingTypes } =
      generateGalaxy(galaxySize, aiCount + 1);

    const playerEmp = genEmpires.find((e: any) => e.race === 'Human') || genEmpires[0];
    const homeSystem = generatedSystems.find((s) => s.owner === playerEmp.id);
    const initialDiscovered = homeSystem ? [homeSystem.id] : [];
    const initialDiscoveredPlanets = homeSystem ? homeSystem.planets.map((p) => p.id) : [];

    set({
      turn: 1,
      screen: 'galaxy',
      systems: generatedSystems,
      empires: genEmpires,
      ships: [],
      technologies,
      shipDesigns,
      leaders,
      buildingTypes,
      playerId: playerEmp.id,
      gameStarted: true,
      selectedSystem: null,
      selectedPlanet: null,
      selectedShip: null,
      selectedShips: [],
      discoveredSystems: initialDiscovered,
      discoveredPlanets: initialDiscoveredPlanets,
      viewedSystem: homeSystem ? homeSystem.id : null,
      pilotedShipId: null,
      pilotSession: null,
    });
  },

  ...createRealtimeActions(set, get),
}));
