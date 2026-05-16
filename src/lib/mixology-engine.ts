import { findNativeCreatureDef, type CreatureTypeDef } from './creatures';
import { HYBRID_CATALOG, LEGENDARY_RECIPES } from './hybrids';
import { dedupeCodexEntries } from './research-lab';
import type {
  CreatureSample,
  HybridInstance,
  MixingJob,
  Planet,
  Physicist,
  PlanetMixBonuses,
  HybridDeployEffect,
} from './types';

const TIER_BASE_WEIGHT: Record<number, number> = {
  1: 50,
  2: 25,
  3: 15,
  4: 8,
  5: 2,
};

export interface MixologyOutcomePreview {
  typeId: string;
  name: string;
  tier: number;
  rawWeight: number;
  percent: number;
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function parentTagFingerprint(pa: CreatureTypeDef, pb: CreatureTypeDef): Set<string> {
  return new Set([...pa.tags, ...pb.tags]);
}

function hasDisharmony(tags: Set<string>): boolean {
  if (tags.has('thermal') && tags.has('cryo')) return true;
  if (tags.has('toxic') && tags.has('photic')) return true;
  return false;
}

function allowedMaxTier(labLevel: number): number {
  return Math.min(5, Math.max(1, labLevel + 1));
}

function scoreCandidate(def: CreatureTypeDef, fp: Set<string>): number {
  return def.tags.filter((t) => fp.has(t)).length;
}

/** Resolve species by native or hybrid catalog id. */
export function lookupSpeciesDef(id: string): CreatureTypeDef | undefined {
  return findNativeCreatureDef(id) ?? HYBRID_CATALOG.find((h) => h.id === id);
}

/**
 * Build up to 9 weighted hybrid outcomes for UI + rolling.
 */
export function resolveOutcomePool(
  parentA: CreatureTypeDef,
  parentB: CreatureTypeDef,
  ctx: { labLevel: number; physicistLevel: number }
): { outcomes: MixologyOutcomePreview[]; lethalPercent: number } {
  const fp = parentTagFingerprint(parentA, parentB);
  const dish = hasDisharmony(fp);
  const lethalBaseline = dish ? 5 : 2;

  const recipeOverrideId = LEGENDARY_RECIPES.get(pairKey(parentA.id, parentB.id));

  const scored = HYBRID_CATALOG.map((h) => ({ def: h, score: scoreCandidate(h, fp) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const cap = recipeOverrideId ? 8 : 9;
  let poolDefs = scored.slice(0, cap).map((x) => x.def);

  if (recipeOverrideId) {
    const legend = HYBRID_CATALOG.find((h) => h.id === recipeOverrideId);
    if (legend && !poolDefs.some((p) => p.id === legend.id)) {
      poolDefs = [legend, ...poolDefs];
    }
  }

  if (poolDefs.length === 0) {
    poolDefs = HYBRID_CATALOG.filter((h) => h.tier === 1).slice(0, 3);
  }

  const maxT = allowedMaxTier(ctx.labLevel);
  const apexBoost = parentA.tags.includes('apex') && parentB.tags.includes('apex') ? 1.3 : 1;

  const shift = Math.min(0.5, (ctx.physicistLevel - 1) * 0.05);

  const rawOutcomes: MixologyOutcomePreview[] = [];

  for (const def of poolDefs) {
    if (def.tier > maxT) continue;
    let w = TIER_BASE_WEIGHT[def.tier] ?? 10;
    if (def.tier >= 4) w *= apexBoost;
    if (shift > 0 && def.tier > 1) w *= 1 + shift * (def.tier / 5);
    if (def.tier === 1) w *= Math.max(0.35, 1 - shift);
    rawOutcomes.push({
      typeId: def.id,
      name: def.name,
      tier: def.tier,
      rawWeight: w,
      percent: 0,
    });
  }

  if (rawOutcomes.length === 0) {
    const fallback = HYBRID_CATALOG.find((h) => h.tier === 1)!;
    rawOutcomes.push({
      typeId: fallback.id,
      name: fallback.name,
      tier: 1,
      rawWeight: 100,
      percent: 100,
    });
    return { outcomes: rawOutcomes, lethalPercent: lethalBaseline };
  }

  const lethalWeight = lethalBaseline;
  const traitSum = rawOutcomes.reduce((s, o) => s + o.rawWeight, 0) + lethalWeight;
  for (const o of rawOutcomes) {
    o.percent = Math.round((o.rawWeight / traitSum) * 1000) / 10;
  }

  return { outcomes: rawOutcomes, lethalPercent: Math.round((lethalWeight / traitSum) * 1000) / 10 };
}

/** Weighted roll; returns null = lethal failed splice. */
export function rollOutcomeFromPool(
  outcomes: MixologyOutcomePreview[],
  lethalPercent: number,
  rng: () => number = Math.random
): string | null {
  const r = rng() * 100;
  if (r < lethalPercent) return null;
  const remainder = 100 - lethalPercent;
  const u = ((r - lethalPercent) / remainder) * (outcomes.reduce((s, o) => s + o.percent, 0) || 1);
  let acc = 0;
  for (const o of outcomes) {
    acc += o.percent;
    if (u <= acc) return o.typeId;
  }
  return outcomes[outcomes.length - 1]?.typeId ?? null;
}

export function computeMixingCost(parentA: CreatureTypeDef, parentB: CreatureTypeDef, labLevel: number): {
  credits: number;
  durationSeconds: number;
} {
  const baseCredits = 50 + (parentA.tier + parentB.tier) * 10;
  const baseDur = 18 + Math.max(parentA.tier, parentB.tier) * 4 - labLevel * 0.8;
  return {
    credits: Math.round(baseCredits * (1 - labLevel * 0.03)),
    durationSeconds: Math.max(12, Math.round(baseDur)),
  };
}

export function countSamplesForType(
  planet: Planet,
  creatureTypeId: string
): number {
  const inv = planet.researchLab?.specimenInventory ?? [];
  return inv.filter((s) => s.creatureTypeId === creatureTypeId).length;
}

export function hasCataloguedSpecies(planet: Planet, speciesTypeId: string): boolean {
  const entries = planet.researchLab?.codexEntries ?? [];
  return entries.some((e) => {
    if (e.speciesTypeId !== speciesTypeId) return false;
    if (e.type === 'hybrid') return true;
    return e.fieldResearchComplete !== false;
  });
}

export function canStartMix(
  planet: Planet,
  parentTypeA: string,
  parentTypeB: string,
  physicist: Physicist | undefined,
  credits: number
): { ok: boolean; reason?: string } {
  if (!planet.researchLab) return { ok: false, reason: 'No research lab' };
  if (parentTypeA === parentTypeB) return { ok: false, reason: 'Choose two different species' };
  if (!physicist || physicist.status !== 'idle') return { ok: false, reason: 'Needs idle physicist' };
  const da = lookupSpeciesDef(parentTypeA);
  const db = lookupSpeciesDef(parentTypeB);
  if (!da || !db) return { ok: false, reason: 'Unknown species' };
  if (!hasCataloguedSpecies(planet, parentTypeA) || !hasCataloguedSpecies(planet, parentTypeB)) {
    return { ok: false, reason: 'Both parents must be fully catalogued' };
  }
  if (countSamplesForType(planet, parentTypeA) < 1 || countSamplesForType(planet, parentTypeB) < 1) {
    return { ok: false, reason: 'Need at least one sample per parent' };
  }
  const { credits: cost } = computeMixingCost(da, db, planet.researchLab.level);
  if (credits < cost) return { ok: false, reason: `Need ${cost} BC` };
  return { ok: true };
}

export function consumeSamplesForMix(
  planet: Planet,
  parentTypeA: string,
  parentTypeB: string
): { planet: Planet; removed: [CreatureSample, CreatureSample] } | null {
  const lab = planet.researchLab;
  if (!lab) return null;
  const inv = lab.specimenInventory ?? [];
  const ia = inv.findIndex((s) => s.creatureTypeId === parentTypeA);
  const ib = inv.findIndex((s) => s.creatureTypeId === parentTypeB);
  if (ia < 0 || ib < 0) return null;
  const sa = inv[ia];
  const sb = inv[ib];
  let next = [...inv];
  next.splice(Math.max(ia, ib), 1);
  next.splice(Math.min(ia, ib), 1);
  return {
    planet: {
      ...planet,
      researchLab: { ...lab, specimenInventory: next },
    },
    removed: [sa, sb],
  };
}

export function refundSamplesToInventory(planet: Planet, samples: CreatureSample[]): Planet {
  const lab = planet.researchLab;
  if (!lab) return planet;
  return {
    ...planet,
    researchLab: {
      ...lab,
      specimenInventory: [...(lab.specimenInventory ?? []), ...samples],
    },
  };
}

function mergeBonuses(
  current: PlanetMixBonuses | undefined,
  effect: HybridDeployEffect
): PlanetMixBonuses {
  const b: PlanetMixBonuses = { ...current };
  for (const [key, val] of Object.entries(effect.modifiers)) {
    const k = key as keyof PlanetMixBonuses;
    if (k === 'productionMult' || k === 'researchMult' || k === 'shieldsMult' || k === 'foodMult') {
      b[k] = (b[k] ?? 0) + val;
    }
  }
  return b;
}

export function tickPlanetMixology(planet: Planet, dt: number, rng: () => number = Math.random): Planet {
  const jobs = planet.mixingJobs;
  if (!jobs?.length) return planet;

  const nextJobs: MixingJob[] = [];
  let hybridInstances = [...(planet.hybrids ?? [])];
  let codexEntries = [...(planet.researchLab?.codexEntries ?? [])];
  let physicists = [...(planet.physicists ?? [])];
  let lab = planet.researchLab;

  for (const job of jobs) {
    const rate = 100 / Math.max(1, job.durationSeconds);
    const nextProg = Math.min(100, job.progress + rate * dt);
    if (nextProg >= 100) {
      const def = lookupSpeciesDef(job.rolledOutcomeTypeId);
      if (def && lab) {
        const hi: HybridInstance = {
          id: `hybrid-inst-${planet.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          hybridTypeId: job.rolledOutcomeTypeId,
          planetId: planet.id,
          createdAt: Date.now(),
          status: 'caged',
          parentSampleHashes: [job.consumedSamples[0]?.dnaHash ?? '', job.consumedSamples[1]?.dnaHash ?? ''],
          parentTypeIds: [job.parentTypeA, job.parentTypeB],
        };
        hybridInstances.push(hi);
        codexEntries.push({
          id: `codex-hybrid-${hi.id}`,
          name: def.name,
          type: 'hybrid',
          planetTypes: [planet.type],
          firstDiscoveredOn: planet.id,
          discoveredBy: job.physicistId,
          dnaSequence: `splice-${hi.id}`,
          traits: [],
          lore: `Lab synthesis of ${job.parentTypeA} × ${job.parentTypeB}. ${def.description}`,
          imageSeed: Math.floor(rng() * 100000),
          speciesTypeId: def.id,
          lineageParentTypeIds: [job.parentTypeA, job.parentTypeB],
          fieldResearchComplete: true,
        });
        lab = { ...lab, codexEntries };
        physicists = physicists.map((ph) =>
          ph.id === job.physicistId
            ? {
                ...ph,
                status: 'idle' as const,
                currentProject: null,
                mixingJobId: null,
                xp: (ph.xp ?? 0) + 15 + def.tier * 5,
              }
            : ph
        );
      } else {
        physicists = physicists.map((ph) =>
          ph.id === job.physicistId
            ? {
                ...ph,
                status: 'idle' as const,
                currentProject: null,
                mixingJobId: null,
              }
            : ph
        );
        if (lab && job.consumedSamples.length) {
          lab = {
            ...lab,
            specimenInventory: [...(lab.specimenInventory ?? []), ...job.consumedSamples],
            codexEntries,
          };
        }
      }
    } else {
      nextJobs.push({ ...job, progress: nextProg });
    }
  }

  const labNext = lab ? { ...lab, codexEntries: dedupeCodexEntries(codexEntries) } : lab;

  return {
    ...planet,
    researchLab: labNext,
    mixingJobs: nextJobs.length ? nextJobs : undefined,
    hybrids: hybridInstances,
    physicists,
  };
}

export { mergeBonuses as mergeDeployEffectIntoBonuses };
