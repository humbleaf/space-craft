/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StoreApi } from 'zustand';
import * as THREE from 'three';
import type {
  BuildingType,
  CodexEntry,
  CreatureSample,
  Empire,
  GameState,
  LabSpecialization,
  MixingJob,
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
  dedupeCodexEntries,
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
import { createCreatureFromTypeDef } from './creatures';
import {
  canStartMix,
  computeMixingCost,
  consumeSamplesForMix,
  lookupSpeciesDef,
  mergeDeployEffectIntoBonuses,
  refundSamplesToInventory,
  resolveOutcomePool,
  rollOutcomeFromPool,
  tickPlanetMixology,
} from './mixology-engine';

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
  let base = p.population * richMult * 2 + p.factories * richMult * 0.5;
  const pm = p.mixBonuses?.productionMult ?? 0;
  base *= 1 + pm;
  return Math.round(base * 10) / 10;
}

function planetResearchRate(p: Planet): number {
  const richMult = RICH_MULT[p.richness] || 1;
  let r = p.population * (p.resSpending / 100) * richMult;
  r *= 1 + (p.mixBonuses?.researchMult ?? 0);
  return Math.round(r * 10) / 10;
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

function fieldStudyCodexId(creatureId: string): string {
  return `codex-field-${creatureId}`;
}

function removePendingFieldCodex(lab: NonNullable<Planet['researchLab']>, creatureId: string) {
  const id = fieldStudyCodexId(creatureId);
  return {
    ...lab,
    codexEntries: (lab.codexEntries || []).filter(
      (e) => e.id !== id && !(e.creatureInstanceId === creatureId && e.fieldResearchComplete === false)
    ),
  };
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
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

            p = tickPlanetMixology(p, dt);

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
          const list =
            p.scanDrones?.length
              ? p.scanDrones.map((d) => ({ ...d }))
              : p.scanDrone
                ? [{ ...p.scanDrone }]
                : [];
          if (list.length === 0 || !p.exploredMap) return p;

          let exploredMap = p.exploredMap.map((row) => [...row]);
          let fogProgress = (p.fogProgress || createFogProgress()).map((row) => [...row]);

          for (let i = 0; i < list.length; i++) {
            const planetSlice: Planet = {
              ...p,
              exploredMap,
              fogProgress,
              scanDrones: list,
              scanDrone: list[i],
            };
            const step = getNextScanDroneStepRandom(planetSlice, i);
            if (!step) continue;
            list[i] = step.scanDrone;
            exploredMap = step.exploredMap;
            fogProgress = step.fogProgress;
          }

          return {
            ...p,
            scanDrone: list[0],
            scanDrones: list,
            exploredMap,
            fogProgress,
          };
        }),
      }));
    },

    normalizeLabCodex: (planetId: string) => {
      let planet: Planet | undefined;
      for (const sys of get().systems) {
        planet = sys.planets.find((p) => p.id === planetId);
        if (planet) break;
      }
      const lab = planet?.researchLab;
      if (!lab?.codexEntries?.length) return;
      const deduped = dedupeCodexEntries(lab.codexEntries);
      const unchanged =
        deduped.length === lab.codexEntries.length &&
        deduped.every((e, i) => e === lab.codexEntries[i]);
      if (unchanged) return;

      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const rl = p.researchLab;
          if (!rl?.codexEntries?.length) return p;
          return {
            ...p,
            researchLab: { ...rl, codexEntries: dedupeCodexEntries(rl.codexEntries) },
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
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const b = p.biologists?.find((x) => x.id === biologistId);
          const targetId =
            b && (b.status === 'following' || b.status === 'studying') && b.followTarget
              ? b.followTarget
              : null;

          let next: Planet = {
            ...p,
            biologists: (p.biologists || []).map((x) =>
              x.id === biologistId
                ? {
                    ...x,
                    status: 'idle' as const,
                    currentTarget: null,
                    followTarget: null,
                    path: undefined,
                    pathIndex: undefined,
                    studyTimer: undefined,
                  }
                : x
            ),
          };

          if (targetId && p.researchLab) {
            const creature = p.creatures?.find((c) => c.id === targetId);
            if (creature && !creature.studied) {
              next = {
                ...next,
                researchLab: removePendingFieldCodex(p.researchLab, targetId),
                creatures: (p.creatures || []).map((c) =>
                  c.id === targetId ? { ...c, studyProgress: undefined } : c
                ),
              };
            }
          }
          return next;
        }),
      }));
    },

    beginCreatureFieldStudy: (planetId: string, biologistId: string, creatureId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const creature = p.creatures?.find((c) => c.id === creatureId);
          const lab = p.researchLab;
          if (!creature || creature.studied || !lab) return p;

          const entries = lab.codexEntries || [];
          const pendingId = fieldStudyCodexId(creatureId);
          if (entries.some((e) => e.id === pendingId)) return p;

          const pending: CodexEntry = {
            id: pendingId,
            name: creature.name,
            type: 'creature',
            planetTypes: [p.type],
            firstDiscoveredOn: p.id,
            discoveredBy: biologistId,
            dnaSequence: 'pending',
            traits: [],
            lore: creature.description,
            imageSeed: Math.floor(Math.abs(hashString(creature.typeId + creature.id)) % 100000),
            speciesTypeId: creature.typeId,
            creatureInstanceId: creatureId,
            fieldResearchProgress: 0,
            fieldResearchComplete: false,
          };

          return {
            ...p,
            researchLab: {
              ...lab,
              codexEntries: [...entries, pending],
            },
          };
        }),
      }));
    },

    sendBiologistToStudy: (planetId: string, biologistId: string, creatureId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const creature = p.creatures?.find((c) => c.id === creatureId);
          if (!creature) return p;
          return {
            ...p,
            biologists: (p.biologists || []).map((b) => {
              if (b.id !== biologistId) return b;
              if (b.status !== 'idle' && b.status !== 'collecting') return b;
              return {
                ...b,
                status: 'following' as const,
                followTarget: creatureId,
                path: undefined,
                pathIndex: 0,
                studyTimer: 0,
              };
            }),
          };
        }),
      }));
    },

    updateStudyProgress: (planetId: string, biologistId: string, creatureId: string, progress: number) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const pendingId = fieldStudyCodexId(creatureId);
          const lab = p.researchLab;
          const nextCodex =
            lab &&
            (lab.codexEntries || []).map((e) =>
              e.id === pendingId || (e.creatureInstanceId === creatureId && e.fieldResearchComplete === false)
                ? {
                    ...e,
                    fieldResearchProgress: progress,
                    discoveredBy: biologistId,
                  }
                : e
            );

          return {
            ...p,
            biologists: (p.biologists || []).map((b) =>
              b.id === biologistId && b.followTarget === creatureId
                ? { ...b, status: 'studying' as const, studyTimer: progress }
                : b
            ),
            creatures: (p.creatures || []).map((c) =>
              c.id === creatureId ? { ...c, studyProgress: progress } : c
            ),
            researchLab:
              lab && nextCodex ? { ...lab, codexEntries: nextCodex } : p.researchLab,
          };
        }),
      }));
    },

    completeStudy: (planetId: string, biologistId: string, creatureId: string) => {
      set((state) => {
        const systems = mapSystemsPlanets(state.systems, planetId, (p) => {
          const creature = p.creatures?.find((c) => c.id === creatureId);
          if (!creature) return p;

          const biologist = p.biologists?.find((b) => b.id === biologistId);
          if (!biologist) return p;

          const studiedDef = lookupSpeciesDef(creature.typeId);
          const lineage: [string, string] | undefined =
            creature.lineageParentTypeIds ??
            studiedDef?.parentTypeIds ??
            undefined;
          const isHybridSpecies = studiedDef?.isHybrid === true;

          const newSample: CreatureSample = {
            creatureId,
            creatureTypeId: creature.typeId,
            dnaHash: `dna-${creature.typeId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            traits: [],
            quality: Math.max(1, Math.min(5, 3 + Math.floor(Math.random() * 3))),
            collectedAt: Date.now(),
          };

          const finalCodex: CodexEntry = {
            id: `codex-${creature.typeId}-${Date.now()}`,
            name: creature.name,
            type: isHybridSpecies ? 'hybrid' : 'creature',
            planetTypes: [p.type],
            firstDiscoveredOn: p.id,
            discoveredBy: biologistId,
            dnaSequence: newSample.dnaHash,
            traits: [],
            lore: creature.description,
            imageSeed: Math.floor(Math.random() * 100000),
            fieldResearchProgress: 100,
            fieldResearchComplete: true,
            speciesTypeId: creature.typeId,
            ...(isHybridSpecies && lineage ? { lineageParentTypeIds: [...lineage].sort() as [string, string] } : {}),
          };

          const lab = p.researchLab;
          let codexEntries = lab?.codexEntries || [];
          const pendingId = fieldStudyCodexId(creatureId);
          const idx = codexEntries.findIndex(
            (e) => e.id === pendingId || (e.creatureInstanceId === creatureId && e.fieldResearchComplete === false)
          );
          if (idx >= 0) {
            codexEntries = [...codexEntries];
            codexEntries[idx] = finalCodex;
          } else {
            const duplicateCatalogued = codexEntries.some(
              (e) =>
                e.speciesTypeId === creature.typeId && e.fieldResearchComplete !== false
            );
            if (!duplicateCatalogued) {
              codexEntries = [...codexEntries, finalCodex];
            } else {
              codexEntries = [...codexEntries];
            }
          }

          codexEntries = dedupeCodexEntries(codexEntries);

          return {
            ...p,
            biologists: (p.biologists || []).map((b) =>
              b.id === biologistId
                ? {
                    ...b,
                    status: 'idle' as const,
                    followTarget: null,
                    path: undefined,
                    pathIndex: undefined,
                    studyTimer: undefined,
                    xp: (b.xp || 0) + 25,
                    samples: [...(b.samples || []), newSample],
                    discoveredCreatures: [...(b.discoveredCreatures || []), creatureId],
                  }
                : b
            ),
            creatures: (p.creatures || []).map((c) =>
              c.id === creatureId
                ? { ...c, studied: true, studiedBy: biologistId, studyProgress: 100 }
                : c
            ),
            researchLab: lab
              ? {
                  ...lab,
                  specimenInventory: [...(lab.specimenInventory || []), newSample],
                  discoveredCreatures: [...(lab.discoveredCreatures || []), creatureId],
                  codexEntries,
                }
              : p.researchLab,
          };
        });
        return { systems };
      });
    },

    startMixing: (
      planetId: string,
      parentTypeA: string,
      parentTypeB: string,
      physicistId: string
    ): { ok: boolean; lethal?: boolean; reason?: string } => {
      const state = get();
      const emp = state.empires.find((e) => e.id === state.playerId);
      if (!emp) return { ok: false, reason: 'No empire' };

      let planet: Planet | null = null;
      for (const sys of state.systems) {
        const p = sys.planets.find((pl) => pl.id === planetId);
        if (p) {
          planet = p;
          break;
        }
      }
      if (!planet) return { ok: false, reason: 'Planet not found' };

      const phys = planet.physicists?.find((p) => p.id === physicistId);
      const check = canStartMix(planet, parentTypeA, parentTypeB, phys, emp.credits);
      if (!check.ok) return { ok: false, reason: check.reason };

      const da = lookupSpeciesDef(parentTypeA);
      const db = lookupSpeciesDef(parentTypeB);
      if (!da || !db) return { ok: false, reason: 'Unknown species' };

      const { outcomes, lethalPercent } = resolveOutcomePool(da, db, {
        labLevel: planet.researchLab!.level,
        physicistLevel: phys!.level,
      });
      const rolled = rollOutcomeFromPool(outcomes, lethalPercent);
      if (!rolled) {
        return { ok: false, lethal: true, reason: 'Lethal splice — incompatible genomes this cycle.' };
      }

      const consumed = consumeSamplesForMix(planet, parentTypeA, parentTypeB);
      if (!consumed) return { ok: false, reason: 'Samples unavailable' };

      const { credits: cost, durationSeconds } = computeMixingCost(da, db, planet.researchLab!.level);

      const job: MixingJob = {
        id: `mix-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        parentTypeA,
        parentTypeB,
        physicistId,
        progress: 0,
        durationSeconds,
        rolledOutcomeTypeId: rolled,
        consumedSamples: consumed.removed,
        creditsPaid: cost,
      };

      set((s) => ({
        empires: s.empires.map((e) =>
          e.id === state.playerId ? { ...e, credits: Math.round((e.credits - cost) * 10) / 10 } : e
        ),
        systems: mapSystemsPlanets(s.systems, planetId, (p) => {
          const inv = consumed.planet.researchLab?.specimenInventory;
          const lab = p.researchLab ? { ...p.researchLab, specimenInventory: inv } : p.researchLab;
          return {
            ...p,
            researchLab: lab,
            mixingJobs: [...(p.mixingJobs ?? []), job],
            physicists: (p.physicists ?? []).map((ph) =>
              ph.id === physicistId
                ? {
                    ...ph,
                    status: 'mixing' as const,
                    mixingJobId: job.id,
                    currentProject: `mix:${job.id}`,
                  }
                : ph
            ),
          };
        }),
      }));

      return { ok: true };
    },

    cancelMixing: (planetId: string, jobId: string) => {
      set((state) => {
        let refundCredits = 0;
        const systems = mapSystemsPlanets(state.systems, planetId, (p) => {
          const job = p.mixingJobs?.find((j) => j.id === jobId);
          if (!job) return p;
          refundCredits = job.creditsPaid;
          let np = refundSamplesToInventory(p, job.consumedSamples);
          np = {
            ...np,
            mixingJobs: (np.mixingJobs ?? []).filter((j) => j.id !== jobId),
            physicists: (np.physicists ?? []).map((ph) =>
              ph.mixingJobId === jobId || (ph.id === job.physicistId && ph.status === 'mixing')
                ? { ...ph, status: 'idle' as const, mixingJobId: null, currentProject: null }
                : ph
            ),
          };
          return np;
        });
        return {
          systems,
          empires: state.empires.map((e) =>
            e.id === state.playerId ? { ...e, credits: Math.round((e.credits + refundCredits) * 10) / 10 } : e
          ),
        };
      });
    },

    releaseHybridToWild: (planetId: string, hybridId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const hi = p.hybrids?.find((h) => h.id === hybridId);
          if (!hi || hi.status !== 'caged') return p;
          const def = lookupSpeciesDef(hi.hybridTypeId);
          if (!def) return p;
          const nextIdx = p.creatures?.length ?? 0;
          const creature = createCreatureFromTypeDef(p, def, nextIdx, {
            labOrigin: 'release',
            lineageParentTypeIds: hi.parentTypeIds,
            seed: hi.createdAt ^ (nextIdx * 2654435761),
          });
          if (!creature) return p;
          return {
            ...p,
            creatures: [...(p.creatures ?? []), creature],
            hybrids: (p.hybrids ?? []).map((h) =>
              h.id === hybridId ? { ...h, status: 'released' as const } : h
            ),
          };
        }),
      }));
    },

    deployHybrid: (planetId: string, hybridId: string, slot: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => {
          const hi = p.hybrids?.find((h) => h.id === hybridId);
          if (!hi || hi.status !== 'caged') return p;
          const def = lookupSpeciesDef(hi.hybridTypeId);
          const withDeploy =
            def?.deployEffect != null
              ? { mixBonuses: mergeDeployEffectIntoBonuses(p.mixBonuses, def.deployEffect) }
              : {};
          const nextIdx = p.creatures?.length ?? 0;
          const deployCreature =
            def != null
              ? createCreatureFromTypeDef(p, def, nextIdx, {
                  labOrigin: 'deploy',
                  lineageParentTypeIds: hi.parentTypeIds,
                  seed: (hi.createdAt ^ 0x5bd1e995) + nextIdx * 131,
                })
              : null;
          return {
            ...p,
            ...withDeploy,
            ...(deployCreature ? { creatures: [...(p.creatures ?? []), deployCreature] } : {}),
            hybrids: (p.hybrids ?? []).map((h) =>
              h.id === hybridId ? { ...h, status: 'deployed' as const, deployedSlot: slot } : h
            ),
          };
        }),
      }));
    },

    vaultHybrid: (planetId: string, hybridId: string) => {
      set((state) => ({
        systems: mapSystemsPlanets(state.systems, planetId, (p) => ({
          ...p,
          hybrids: (p.hybrids ?? []).map((h) =>
            h.id === hybridId ? { ...h, status: 'vaulted' as const } : h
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
