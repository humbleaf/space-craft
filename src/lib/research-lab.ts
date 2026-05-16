import { Planet, ResearchLabData, ResearchProject, Biologist, Physicist, LabSpecialization, CreatureSample, CreatureTrait, CodexEntry } from './types';

const BIOLOGIST_NAMES = ['Dr. Sato', 'Dr. Chen', 'Dr. Patel', 'Dr. Novak', 'Dr. Okafor', 'Dr. Kim', 'Dr. Lopez', 'Dr. Ivanov', 'Dr. Bauer', 'Dr. Nakamura'];
const PHYSICIST_NAMES = ['Dr. Tesla', 'Dr. Curie', 'Dr. Feynman', 'Dr. Bose', 'Dr. Meitner', 'Dr. Dirac', 'Dr. Noether', 'Dr. Raman', 'Dr. Wu', 'Dr. Landau'];

/** Initialize a fresh ResearchLabData when a Research Lab building completes. */
export function initializeResearchLab(): ResearchLabData {
  return {
    level: 1,
    specialization: null,
    upgradeProgress: 0,
    upgradeCost: 100,
    unlockedTechs: [],
    activeProjects: [],
    completedProjects: [],
  };
}

/** Get upgrade cost for next level. Scales: 100 * level BC. */
export function getUpgradeCost(level: number): number {
  return 100 * level;
}

/** Start upgrading the lab. Returns updated lab or null if already maxed or no funds. */
export function startLabUpgrade(lab: ResearchLabData, credits: number): { lab: ResearchLabData; success: boolean } {
  if (lab.level >= 5) return { lab, success: false };
  const cost = getUpgradeCost(lab.level);
  if (credits < cost) return { lab, success: false };
  return {
    lab: { ...lab, upgradeProgress: 0, upgradeCost: cost },
    success: true,
  };
}

/** Tick lab upgrade by dt seconds. Takes 60s per level. */
export function tickLabUpgrade(lab: ResearchLabData, dt: number): ResearchLabData {
  if (lab.upgradeProgress >= 100 || lab.level >= 5) return lab;
  const rate = 100 / 60; // % per second
  const next = Math.min(100, lab.upgradeProgress + rate * dt);
  if (next >= 100) {
    return {
      ...lab,
      level: lab.level + 1,
      upgradeProgress: 0,
      upgradeCost: getUpgradeCost(lab.level + 1),
      unlockedTechs: [...lab.unlockedTechs],
    };
  }
  return { ...lab, upgradeProgress: next };
}

/** Collapse duplicate codex rows per species (completed creatures / hybrids) and keep at most one pending field-study per species. */
export function dedupeCodexEntries(entries: CodexEntry[]): CodexEntry[] {
  if (entries.length <= 1) return entries;

  const completedCreature = new Map<string, CodexEntry>();
  const completedHybrid = new Map<string, CodexEntry>();
  const pendingBySpecies = new Map<string, CodexEntry>();
  const orphan: CodexEntry[] = [];

  for (const e of entries) {
    const sid = e.speciesTypeId;
    if (!sid) {
      orphan.push(e);
      continue;
    }

    if (e.fieldResearchComplete === false) {
      const prev = pendingBySpecies.get(sid);
      if (
        !prev ||
        (e.fieldResearchProgress ?? 0) > (prev.fieldResearchProgress ?? 0) ||
        ((e.fieldResearchProgress ?? 0) === (prev.fieldResearchProgress ?? 0) && e.id.localeCompare(prev.id) < 0)
      ) {
        pendingBySpecies.set(sid, e);
      }
      continue;
    }

    if (e.type === 'hybrid') {
      const key = e.lineageParentTypeIds
        ? `${sid}::${[e.lineageParentTypeIds[0], e.lineageParentTypeIds[1]].sort().join(':')}`
        : sid;
      const prev = completedHybrid.get(key);
      if (!prev || e.id.localeCompare(prev.id) < 0) completedHybrid.set(key, e);
      continue;
    }

    const prev = completedCreature.get(sid);
    if (!prev || e.id.localeCompare(prev.id) < 0) completedCreature.set(sid, e);
  }

  // Same species id must not appear as both finalized creature + hybrid rows (legacy saves / older field-study codex).
  for (const hybridKey of completedHybrid.keys()) {
    const hybridSid = hybridKey.includes('::')
      ? hybridKey.slice(0, hybridKey.indexOf('::'))
      : hybridKey;
    completedCreature.delete(hybridSid);
  }

  const finalizedSpeciesIds = new Set<string>([
    ...completedCreature.keys(),
    ...[...completedHybrid.keys()].map((k) => k.split('::')[0] || k),
  ]);
  for (const sid of finalizedSpeciesIds) {
    pendingBySpecies.delete(sid);
  }

  return [
    ...orphan,
    ...completedCreature.values(),
    ...completedHybrid.values(),
    ...pendingBySpecies.values(),
  ];
}

/** Set specialization (biology or physics). Can only be done once. */
export function setSpecialization(lab: ResearchLabData, spec: LabSpecialization): ResearchLabData {
  if (lab.specialization !== null) return lab;
  const starterProjects = spec === 'biology' ? DEFAULT_BIOLOGY_PROJECTS : DEFAULT_PHYSICS_PROJECTS;
  return {
    ...lab,
    specialization: spec,
    activeProjects: starterProjects.map((p) => ({ ...p, progress: 0, completed: false })),
  };
}

/** Default starter projects for Biology specialization. */
export const DEFAULT_BIOLOGY_PROJECTS: ResearchProject[] = [
  { id: 'bio-creature-survey', name: 'Creature Survey', category: 'biology', progress: 0, cost: 50, timeSeconds: 30, effect: 'Unlocks biologist unit and creature scanning', prerequisites: [], requiresSamples: false, completed: false },
  { id: 'bio-sample-analysis', name: 'Sample Analysis', category: 'biology', progress: 0, cost: 75, timeSeconds: 45, effect: 'Unlocks sample collection and DNA extraction', prerequisites: ['bio-creature-survey'], requiresSamples: true, completed: false },
  { id: 'bio-genetic-sequencing', name: 'Genetic Sequencing', category: 'biology', progress: 0, cost: 100, timeSeconds: 60, effect: 'Unlocks genome sequencing and codex', prerequisites: ['bio-sample-analysis'], requiresSamples: true, completed: false },
  { id: 'bio-synthetic-life', name: 'Synthetic Life', category: 'biology', progress: 0, cost: 150, timeSeconds: 90, effect: 'Unlocks mixing lab and creature synthesis', prerequisites: ['bio-genetic-sequencing'], requiresSamples: true, completed: false },
];

/** Default starter projects for Physics specialization. */
export const DEFAULT_PHYSICS_PROJECTS: ResearchProject[] = [
  { id: 'phys-quantum-computing', name: 'Quantum Computing', category: 'physics', progress: 0, cost: 100, timeSeconds: 60, effect: '+20% research speed empire-wide', prerequisites: [], requiresSamples: false, completed: false },
  { id: 'phys-warp-drives', name: 'Warp Drives', category: 'physics', progress: 0, cost: 150, timeSeconds: 90, effect: 'Ship speed +30%', prerequisites: ['phys-quantum-computing'], requiresSamples: false, completed: false },
  { id: 'phys-shield-harmonics', name: 'Shield Harmonics', category: 'physics', progress: 0, cost: 120, timeSeconds: 75, effect: 'Planet shields +50%', prerequisites: ['phys-quantum-computing'], requiresSamples: false, completed: false },
  { id: 'phys-particle-beams', name: 'Particle Beams', category: 'physics', progress: 0, cost: 140, timeSeconds: 80, effect: 'Unlocks new weapon tech', prerequisites: ['phys-warp-drives', 'phys-shield-harmonics'], requiresSamples: false, completed: false },
];

/** Tick all active projects on a lab. Returns updated lab + list of newly completed project IDs. */
export function tickLabProjects(lab: ResearchLabData, dt: number): { lab: ResearchLabData; completed: string[] } {
  const completed: string[] = [];
  const nextProjects = lab.activeProjects.map((p) => {
    if (p.completed || p.progress >= 100) return p;
    const rate = 100 / Math.max(p.timeSeconds, 1);
    const next = Math.min(100, p.progress + rate * dt);
    if (next >= 100) {
      completed.push(p.id);
      return { ...p, progress: 100, completed: true };
    }
    return { ...p, progress: next };
  });

  return {
    lab: {
      ...lab,
      activeProjects: nextProjects,
      completedProjects: [...lab.completedProjects, ...completed],
    },
    completed,
  };
}

/** Hire a new biologist on a planet. Costs 50 BC. */
export function hireBiologist(
  planetId: string,
  existing: Biologist[] = [],
  baseX?: number,
  baseY?: number
): Biologist {
  const idx = existing.length % BIOLOGIST_NAMES.length;
  return {
    id: `bio-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: BIOLOGIST_NAMES[idx],
    level: 1,
    xp: 0,
    currentPlanetId: planetId,
    status: 'idle',
    samples: [],
    discoveredCreatures: [],
    currentTarget: null,
    x: baseX ?? 64,
    y: baseY ?? 64,
  };
}

/** Hire a new physicist on a planet. Costs 50 BC. */
export function hirePhysicist(planetId: string, existing: Physicist[] = []): Physicist {
  const idx = existing.length % PHYSICIST_NAMES.length;
  return {
    id: `phys-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: PHYSICIST_NAMES[idx],
    level: 1,
    xp: 0,
    currentPlanetId: planetId,
    status: 'idle',
    currentProject: null,
    mixingJobId: null,
  };
}

/** Send biologist to collect a sample from a creature. Returns updated biologist. */
export function startSampleCollection(
  biologist: Biologist,
  creatureId: string,
  creatureTraits: CreatureTrait[]
): Biologist {
  if (biologist.status !== 'idle') return biologist;
  return {
    ...biologist,
    status: 'collecting',
    currentTarget: creatureId,
  };
}

/** Complete sample collection. Creates a CreatureSample. */
export function completeSampleCollection(
  biologist: Biologist,
  creatureId: string,
  creatureTypeId: string,
  quality: number
): { biologist: Biologist; sample: CreatureSample } {
  const sample: CreatureSample = {
    creatureId,
    creatureTypeId,
    dnaHash: `dna-${creatureTypeId}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    traits: [], // populated from creature data
    quality: Math.max(1, Math.min(5, quality)),
    collectedAt: Date.now(),
  };
  return {
    biologist: {
      ...biologist,
      status: 'idle',
      currentTarget: null,
      samples: [...biologist.samples, sample],
      xp: biologist.xp + 10,
    },
    sample,
  };
}

/** Create a CodexEntry from a creature and sample. */
export function createCodexEntry(
  creature: { id: string; name: string; typeId: string; description: string; planetId: string },
  sample: CreatureSample,
  biologistId: string,
  planetType: string
): CodexEntry {
  return {
    id: `codex-${creature.typeId}`,
    name: creature.name,
    type: 'creature',
    planetTypes: [planetType as any],
    firstDiscoveredOn: creature.planetId,
    discoveredBy: biologistId,
    dnaSequence: sample.dnaHash,
    traits: sample.traits.map((t) => ({ name: t.name, value: t.value, description: t.description })),
    lore: creature.description,
    imageSeed: Math.floor(Math.random() * 100000),
  };
}

/** Check if a project can be started (prerequisites met). */
export function canStartProject(lab: ResearchLabData, project: ResearchProject): boolean {
  if (project.completed) return false;
  if (lab.completedProjects.indexOf(project.id) >= 0) return false;
  for (const pre of project.prerequisites) {
    if (lab.completedProjects.indexOf(pre) < 0) return false;
  }
  return true;
}

/** Apply project effects to empire/planet. Returns effect description. */
export function applyProjectEffect(project: ResearchProject): string {
  return project.effect;
}
