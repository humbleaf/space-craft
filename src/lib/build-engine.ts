import { Planet, BuildingType, BuildProgress, Building } from './types';
import { initializeResearchLab } from './research-lab';

export function startBuilding(
  planet: Planet,
  buildingType: BuildingType,
  x: number,
  y: number,
  empireCredits: number
): { planet: Planet; success: boolean; error?: string } {
  if (empireCredits < buildingType.cost) {
    return { planet, success: false, error: 'Insufficient credits' };
  }

  // Check prerequisite
  if (buildingType.prerequisite) {
    const hasPre = planet.buildings.some((b) => b.typeId === buildingType.prerequisite);
    if (!hasPre) {
      return { planet, success: false, error: `Requires ${buildingType.prerequisite}` };
    }
  }

  const now = Date.now();
  const rate = 100 / Math.max(buildingType.buildTimeSeconds, 1); // % per second

  const progress: BuildProgress = {
    id: `bp-${now}-${Math.random().toString(36).slice(2, 6)}`,
    buildingTypeId: buildingType.id,
    targetX: x,
    targetY: y,
    progress: 0,
    rate,
    costTotal: buildingType.cost,
    costSpent: buildingType.cost, // deduct immediately
    status: 'building',
    startedAt: now,
  };

  const current = planet.buildProgress || [];
  return {
    planet: {
      ...planet,
      buildProgress: [...current, progress],
    },
    success: true,
  };
}

/** Pure function: advance a single BuildProgress by dt seconds. Returns null if already completed. */
export function tickBuildProgress(bp: BuildProgress, dt: number): BuildProgress | null {
  if (bp.status !== 'building') return bp;
  const nextProgress = Math.min(100, bp.progress + bp.rate * dt);
  if (nextProgress >= 100) {
    return { ...bp, progress: 100, status: 'completed' };
  }
  return { ...bp, progress: nextProgress };
}

/** Advance all builds on a planet by dt seconds. Returns { planet, completed: BuildProgress[] }. */
export function tickPlanetBuilds(planet: Planet, dt: number): { planet: Planet; completed: BuildProgress[] } {
  const current = planet.buildProgress || [];
  const nextProgress: BuildProgress[] = [];
  const completed: BuildProgress[] = [];
  const newBuildings: Building[] = [...(planet.buildings || [])];

  let resultPlanet = planet;
  for (const bp of current) {
    const next = tickBuildProgress(bp, dt);
    if (!next) continue;
    if (next.status === 'completed') {
      completed.push(next);
      // add the built building
      newBuildings.push({
        id: `bld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        typeId: next.buildingTypeId,
        x: next.targetX,
        y: next.targetY,
      });
      // initialize research lab data if this is a research-lab
      if (next.buildingTypeId === 'research-lab' && !resultPlanet.researchLab) {
        resultPlanet = {
          ...resultPlanet,
          researchLab: initializeResearchLab(),
        };
      }
    } else {
      nextProgress.push(next);
    }
  }

  return {
    planet: {
      ...resultPlanet,
      buildProgress: nextProgress,
      buildings: newBuildings,
    },
    completed,
  };
}

export function cancelBuild(planet: Planet, buildId: string): { planet: Planet; refund: number } {
  const current = planet.buildProgress || [];
  let target: BuildProgress | null = null;
  for (const b of current) {
    if (b.id === buildId) { target = b; break; }
  }
  if (!target) return { planet, refund: 0 };

  const refund = Math.round(target.costSpent * (1 - target.progress / 100) * 0.5); // 50% refund of unspent
  const nextProgress: BuildProgress[] = [];
  for (const b of current) {
    if (b.id !== buildId) nextProgress.push(b);
  }
  return {
    planet: {
      ...planet,
      buildProgress: nextProgress,
    },
    refund,
  };
}

export function pauseBuild(planet: Planet, buildId: string): Planet {
  const current = planet.buildProgress || [];
  return {
    ...planet,
    buildProgress: current.map((b) =>
      b.id === buildId ? { ...b, status: b.status === 'paused' ? 'building' : 'paused' } : b
    ),
  };
}
