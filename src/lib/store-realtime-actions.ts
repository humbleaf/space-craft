/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StoreApi } from 'zustand';
import * as THREE from 'three';
import type {
  BuildingType,
  Empire,
  GameState,
  LabSpecialization,
  PilotExitSnapshot,
  Planet,
  PlanetRichness,
  Ship,
  Toast,
} from './types';
import {
  startBuilding as engineStartBuilding,
  tickPlanetBuilds,
  cancelBuild as engineCancelBuild,
  pauseBuild as enginePauseBuild,
} from './build-engine';
import {
  hireBiologist as labHireBiologist,
  hirePhysicist as labHirePhysicist,
  setSpecialization,
  startLabUpgrade,
  tickLabProjects,
  tickLabUpgrade,
} from './research-lab';
import {
  createFogProgress,
  getNextScanDroneStepRandom,
  revealAround,
  tickFogReveal,
} from './scan-drone';
import { getAvailableTechnologies } from './tech-tree';
import { localToGalaxy } from './pilot-physics';
import {
  findNearestSystem,
  getPilotSessionPlanetData,
  MIN_SPAWN_DISTANCE_FROM_SUN,
} from './pilot-scene-builder';

const RICH_MULT: Record<PlanetRichness, number> = {
  'Ultra Poor': 0.5,
  Poor: 1.0,
  Abundant: 1.5,
  Rich: 2.0,
  'Ultra Rich': 3.0,
};

type GameStore = GameState & Record<string, unknown>;
type SetState = StoreApi<GameStore>['setState'];
type GetState = StoreApi<GameStore>['getState'];

function planetIncome(p: Planet): number {
  const richMult = RICH_MULT[p.richness] || 1;
  return p.population * richMult * 2 + p.factories * richMult * 0.5;
}

function planetResearchRate(p: Planet): number {
  const richMult = RICH_MULT[p.richness] || 1;
  return p.population * (p.resSpending / 100) * richMult;
}

function mapSystemsPlanets(
  systems: GameState['systems'],
  planetId: string,
  fn: (p: Planet) => Planet
): GameState['systems'] {
  return systems.map((sys) => ({
    ...sys,
    planets: sys.planets.map((p) => (p.id === planetId ? fn(p) : p)),
  }));
}

function getEmpirePlanets(state: GameState, emp: Empire): Planet[] {
  const out: Planet[] = [];
  for (const pid of emp.planets) {
    for (const sys of state.systems) {
      const p = sys.planets.find((pl) => pl.id === pid);
      if (p) out.push(p);
    }
  }
  return out;
}

export function createRealtimeActions(set: SetState, get: GetState) {
  return {
    pilotedShipId: null as string | null,
    pilotSession: null as GameState['pilotSession'],

    tickEconomy: (dt: number) => {
      set((state) => ({
        empires: state.empires.map((emp) => {
          let income = 0;
          for (const p of getEmpirePlanets(state, emp)) {
            if (p.owner === emp.id) income += planetIncome(p);
          }
          income = Math.round(income * 10) / 10;
          return {
            ...emp,
            credits: Math.round((emp.credits + income * dt) * 10) / 10,
            bcPerTurn: income,
          };
        }),
      }));
    },

    tickResearch: (dt: number) => {
      set((state) => {
        let technologies = state.technologies.map((t) => ({ ...t }));

        const empires = state.empires.map((emp) => {
          let rpGain = 0;
          for (const p of getEmpirePlanets(state, emp)) {
            if (p.owner === emp.id) rpGain += planetResearchRate(p);
          }
          rpGain = Math.round(rpGain * 10) / 10;
          let rpPool = (emp.rpPool ?? emp.researchPoints ?? 0) + rpGain * dt;
          let researchingTechId = emp.researchingTechId ?? null;
          let researchingProgress = emp.researchingProgress ?? 0;
          let completedTechs = [...emp.technologies];

          if (researchingTechId) {
            researchingProgress = Math.min(100, researchingProgress + 10 * dt);
            technologies = technologies.map((t) =>
              t.id === researchingTechId ? { ...t, researching: true, progress: researchingProgress } : t
            );
            if (researchingProgress >= 100) {
              const techId = researchingTechId;
              researchingTechId = null;
              researchingProgress = 0;
              technologies = technologies.map((t) =>
                t.id === techId
                  ? { ...t, researching: false, researched: true, progress: 100 }
                  : t
              );
              if (!completedTechs.includes(techId)) completedTechs.push(techId);
            }
          } else if (emp.id !== state.playerId) {
            const available = getAvailableTechnologies(technologies, completedTechs);
            if (available.length > 0) {
              const pick = available[Math.floor(Math.random() * available.length)];
              if (rpPool >= pick.cost) {
                researchingTechId = pick.id;
                researchingProgress = 0;
                rpPool -= pick.cost;
                technologies = technologies.map((t) =>
                  t.id === pick.id ? { ...t, researching: true, progress: 0 } : { ...t, researching: false }
                );
              }
            }
          }

          return {
            ...emp,
            rpPool: Math.round(rpPool * 10) / 10,
            researchPoints: rpGain,
            researchingTechId,
            researchingProgress,
            technologies: completedTechs,
          };
        });

        return { empires, technologies };
      });
    },

    tickBuildings: (dt: number) => {
      set((state) => ({
        systems: state.systems.map((sys) => ({
          ...sys,
          planets: sys.planets.map((planet) => {
            if (!planet.owner) return planet;
            let p = planet;
            const { planet: afterBuilds } = tickPlanetBuilds(p, dt);
            p = afterBuilds;

            if (p.researchLab) {
              let lab = tickLabUpgrade(p.researchLab, dt);
              const { lab: labAfterProjects } = tickLabProjects(lab, dt);
              p = { ...p, researchLab: labAfterProjects };
            }

            if (p.fogProgress && p.exploredMap) {
              const { fogProgress, newlyExplored } = tickFogReveal(p.fogProgress, p.exploredMap, dt);
              const exploredMap = p.exploredMap.map((row) => [...row]);
              for (const cell of newlyExplored) {
                exploredMap[cell.y][cell.x] = true;
              }
              p = { ...p, fogProgress, exploredMap };
            }

            return p;
          }),
        })),
      }));
    },

    startBuilding: (planetId: string, buildingTypeId: string, x: number, y: number): boolean => {
      const state = get();
      const bt = state.buildingTypes.find((b) => b.id === buildingTypeId) as BuildingType | undefined;
      const emp = state.empires.find((e) => e.id === state.playerId);
      if (!bt || !emp || emp.credits < bt.cost) return false;

      let success = false;
      set((s) => {
        const systems = s.systems.map((sys) => ({
          ...sys,
          planets: sys.planets.map((p) => {
            if (p.id !== planetId) return p;
            const result = engineStartBuilding(p, bt, x, y, emp.credits);
            if (result.success) success = true;
            return result.planet;
          }),
        }));
        if (!success) return s;
        return {
          systems,
          empires: s.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: e.credits - bt.cost } : e
          ),
        };
      });
      return success;
    },

    cancelBuild: (planetId: string, buildId: string) => {
      set((state) => {
        let refund = 0;
        const systems = mapSystemsPlanets(state.systems, planetId, (p) => {
          const result = engineCancelBuild(p, buildId);
          refund = result.refund;
          return result.planet;
        });
        return {
          systems,
          empires: state.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: e.credits + refund } : e
          ),
        };
      });
    },

    pauseBuild: (planetId: string, buildId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => enginePauseBuild(p, buildId)),
      }));
    },

    startResearch: (techId: string) => {
      const state = get();
      const emp = state.empires.find((e) => e.id === state.playerId);
      const tech = state.technologies.find((t) => t.id === techId);
      if (!emp || !tech) return;
      const rpPool = emp.rpPool ?? emp.researchPoints ?? 0;
      if (rpPool < tech.cost) return;
      const completed = emp.technologies || [];
      const available = getAvailableTechnologies(state.technologies, completed);
      if (!available.some((t) => t.id === techId)) return;

      set({
        technologies: state.technologies.map((t) =>
          t.id === techId ? { ...t, researching: true, progress: 0 } : { ...t, researching: false }
        ),
        empires: state.empires.map((e) =>
          e.id === state.playerId
            ? {
                ...e,
                rpPool: rpPool - tech.cost,
                researchingTechId: techId,
                researchingProgress: 0,
              }
            : e
        ),
      });
    },

    cancelResearch: (techId: string) => {
      const state = get();
      const emp = state.empires.find((e) => e.id === state.playerId);
      const tech = state.technologies.find((t) => t.id === techId);
      if (!emp || !tech) return;
      const refund = Math.round(tech.cost * 0.8);

      set({
        technologies: state.technologies.map((t) =>
          t.id === techId ? { ...t, researching: false, progress: 0 } : t
        ),
        empires: state.empires.map((e) =>
          e.id === state.playerId
            ? {
                ...e,
                rpPool: (e.rpPool ?? 0) + refund,
                researchingTechId: e.researchingTechId === techId ? null : e.researchingTechId,
                researchingProgress: e.researchingTechId === techId ? 0 : e.researchingProgress,
              }
            : e
        ),
      });
    },

    advanceScanDroneStep: (planetId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const step = getNextScanDroneStepRandom(p);
          if (!step) return p;
          return {
            ...p,
            scanDrone: step.scanDrone,
            scanDrones: p.scanDrones?.length
              ? p.scanDrones.map((d, i) => (i === 0 ? step.scanDrone : d))
              : [step.scanDrone],
            exploredMap: step.exploredMap,
            fogProgress: step.fogProgress,
          };
        }),
      }));
    },

    revealFogAt: (planetId: string, x: number, y: number) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          if (!p.exploredMap) return p;
          const exploredMap = p.exploredMap.map((row) => [...row]);
          const fogProgress = p.fogProgress
            ? p.fogProgress.map((row) => [...row])
            : createFogProgress();
          revealAround(exploredMap, fogProgress, x, y, p.scanDrone?.range ?? 5);
          return { ...p, exploredMap, fogProgress };
        }),
      }));
    },

    buyScanDrone: (planetId: string) => {
      const cost = 100;
      set((state) => {
        const emp = state.empires.find((e) => e.id === state.playerId);
        if (!emp || emp.credits < cost) return state;
        return {
          empires: state.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: e.credits - cost } : e
          ),
          systems: mapSystemsPlanets(state.systems, planetId, (p) => {
            const base = p.buildings[0];
            const drone = {
              x: base?.x ?? 64,
              y: base?.y ?? 64,
              pathStep: 0,
              cycleCount: 0,
              range: 5,
              active: true,
            };
            return {
              ...p,
              scanDrones: [...(p.scanDrones || (p.scanDrone ? [p.scanDrone] : [])), drone],
            };
          }),
        };
      });
    },

    setLabSpecialization: (planetId: string, spec: LabSpecialization) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          if (!p.researchLab) return p;
          return { ...p, researchLab: setSpecialization(p.researchLab, spec) };
        }),
      }));
    },

    upgradeLab: (planetId: string) => {
      set((state) => {
        const emp = state.empires.find((e) => e.id === state.playerId);
        if (!emp) return state;
        let spent = false;
        const systems = mapSystemsPlanets(state.systems, planetId, (p) => {
          if (!p.researchLab || spent) return p;
          const result = startLabUpgrade(p.researchLab, emp.credits);
          if (result.success) spent = true;
          return { ...p, researchLab: result.lab };
        });
        if (!spent) return state;
        const planet = systems.flatMap((s) => s.planets).find((p) => p.id === planetId);
        const cost = planet?.researchLab?.upgradeCost ?? 0;
        return {
          systems,
          empires: state.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: e.credits - cost } : e
          ),
        };
      });
    },

    hireBiologist: (planetId: string) => {
      const cost = 50;
      set((state) => {
        const emp = state.empires.find((e) => e.id === state.playerId);
        if (!emp || emp.credits < cost) return state;
        return {
          empires: state.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: e.credits - cost } : e
          ),
          systems: mapSystemsPlanets(state.systems, planetId, (p) => {
            const base = p.buildings[0];
            const bio = labHireBiologist(planetId, p.biologists, base?.x, base?.y);
            return { ...p, biologists: [...(p.biologists || []), bio] };
          }),
        };
      });
    },

    hirePhysicist: (planetId: string) => {
      const cost = 50;
      set((state) => {
        const emp = state.empires.find((e) => e.id === state.playerId);
        if (!emp || emp.credits < cost) return state;
        return {
          empires: state.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: e.credits - cost } : e
          ),
          systems: mapSystemsPlanets(state.systems, planetId, (p) => {
            const phys = labHirePhysicist(planetId, p.physicists);
            return { ...p, physicists: [...(p.physicists || []), phys] };
          }),
        };
      });
    },

    sendBiologistToGather: (planetId: string, biologistId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => ({
          ...p,
          biologists: (p.biologists || []).map((b) =>
            b.id === biologistId ? { ...b, status: 'collecting' as const } : b
          ),
        })),
      }));
    },

    recallBiologist: (planetId: string, biologistId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => ({
          ...p,
          biologists: (p.biologists || []).map((b) =>
            b.id === biologistId
              ? { ...b, status: 'idle' as const, currentTarget: null }
              : b
          ),
        })),
      }));
    },

    isShipDesignAvailable: (designId: string): boolean => {
      const state = get();
      const design = state.shipDesigns.find((d) => d.id === designId);
      const emp = state.empires.find((e) => e.id === state.playerId);
      if (!design || !emp) return false;
      if (!design.requiredTechs?.length) return emp.shipDesigns.includes(designId);
      return design.requiredTechs.every((tid) => emp.technologies.includes(tid));
    },

    getAvailableShipDesigns: () => {
      const state = get();
      return state.shipDesigns.filter((d) => (get() as any).isShipDesignAvailable(d.id));
    },

    isFeatureUnlocked: (_featureId: string) => true,

    saveGame: (): string | null => {
      const state = get();
      try {
        const payload = {
          turn: state.turn,
          screen: state.screen,
          selectedSystem: state.selectedSystem,
          selectedPlanet: state.selectedPlanet,
          selectedShip: state.selectedShip,
          selectedShips: state.selectedShips,
          discoveredSystems: state.discoveredSystems,
          discoveredPlanets: state.discoveredPlanets,
          viewedSystem: state.viewedSystem,
          galaxySize: state.galaxySize,
          difficulty: state.difficulty,
          gameStarted: state.gameStarted,
          systems: state.systems,
          empires: state.empires,
          ships: state.ships,
          technologies: state.technologies,
          shipDesigns: state.shipDesigns,
          leaders: state.leaders,
          playerId: state.playerId,
          zoom: state.zoom,
          cameraTarget: state.cameraTarget,
          showGrid: state.showGrid,
          showRange: state.showRange,
          showNames: state.showNames,
          showTradeRoutes: state.showTradeRoutes,
          buildingTypes: state.buildingTypes,
          pilotedShipId: state.pilotedShipId,
          pilotSession: state.pilotSession,
          toasts: [],
        };
        const json = JSON.stringify(payload);
        if (typeof window !== 'undefined') localStorage.setItem('m3-save', json);
        return json;
      } catch {
        return null;
      }
    },

    loadGame: (json: string): boolean => {
      try {
        const parsed = JSON.parse(json);
        set({
          ...parsed,
          toasts: (parsed.toasts as Toast[]) ?? [],
          pilotedShipId: parsed.pilotedShipId ?? null,
          pilotSession: parsed.pilotSession ?? null,
        });
        return true;
      } catch {
        return false;
      }
    },

    enterPilotMode: (shipId: string): boolean => {
      const state = get();
      const ship = state.ships.find((s) => s.id === shipId);
      if (!ship || ship.owner !== state.playerId) return false;
      if (ship.status === 'moving' && ship.destination) {
        const addToast = get().addToast as ((msg: string, type?: Toast['type']) => void) | undefined;
        addToast?.('Cancel the ship mission before piloting', 'warning');
        return false;
      }

      const host = findNearestSystem(state.systems, ship.x, ship.y, ship.z);
      const localOrigin = host
        ? { x: host.x, y: host.y, z: host.z }
        : { x: ship.x, y: ship.y, z: ship.z };
      const planetData = host ? getPilotSessionPlanetData(host, ship, localOrigin) : null;
      const fallbackSpawn: [number, number, number] = [0, 120, MIN_SPAWN_DISTANCE_FROM_SUN];

      set({
        screen: 'pilot',
        pilotedShipId: shipId,
        pilotSession: planetData
          ? {
              shipId,
              localOrigin,
              hostSystemId: host!.id,
              homePlanetIndex: planetData.homePlanetIndex,
              homePlanetWorld: planetData.homePlanetWorld,
              spawnLocal: planetData.spawnLocal,
              orbitRadius: planetData.planetFrame.orbitRadius,
              orbitAltitude: planetData.planetFrame.orbitAltitude,
            }
          : {
              shipId,
              localOrigin,
              hostSystemId: host?.id ?? null,
              homePlanetIndex: 0,
              homePlanetWorld: fallbackSpawn,
              spawnLocal: [0, 120, 320],
              orbitRadius: 380,
              orbitAltitude: 120,
            },
        selectedShip: shipId,
        selectedShips: [shipId],
      });
      return true;
    },

    exitPilotMode: (snapshot?: PilotExitSnapshot) => {
      const state = get();
      const session = state.pilotSession;
      if (!session) {
        set({ screen: 'galaxy', pilotedShipId: null, pilotSession: null });
        return;
      }

      const localPos = snapshot?.localPosition ?? [0, 0, 0];
      const rotation = snapshot?.rotation ?? [0, 0, 0];
      const origin = session.localOrigin;
      const galaxy = localToGalaxy(new THREE.Vector3(...localPos), origin);

      set((s) => ({
        screen: 'galaxy',
        pilotedShipId: null,
        pilotSession: null,
        ships: s.ships.map((ship: Ship) =>
          ship.id === session.shipId
            ? {
                ...ship,
                x: galaxy.x,
                y: galaxy.y,
                z: galaxy.z,
                rotation,
                status: 'idle',
                destination: null,
                eta: 0,
              }
            : ship
        ),
      }));
    },
  };
}
