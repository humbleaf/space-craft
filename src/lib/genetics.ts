import { CreatureSample, CreatureTrait, CreatureGenome, CodexEntry } from './types';

const TRAIT_POOL: Omit<CreatureTrait, 'value' | 'dominant'>[] = [
  { name: 'Resilience', description: 'Higher health and damage resistance' },
  { name: 'Speed', description: 'Faster movement across terrain' },
  { name: 'Camouflage', description: 'Harder to detect by predators or drones' },
  { name: 'Bioluminescence', description: 'Emits light; attracts mates, repels some predators' },
  { name: 'Toxicity', description: 'Deals poison damage to attackers' },
  { name: 'Regeneration', description: 'Slowly heals over time' },
  { name: 'Intelligence', description: 'Learns faster, better problem solving' },
  { name: 'Aggression', description: 'Higher attack power, more likely to fight' },
  { name: 'Fertility', description: 'Reproduces faster, larger broods' },
  { name: 'Cold Resistance', description: 'Thrives in tundra and barren worlds' },
  { name: 'Heat Resistance', description: 'Thrives in desert and radiated worlds' },
  { name: 'Aquatic', description: 'Can swim; moves faster on water tiles' },
  { name: 'Burrowing', description: 'Can tunnel through mountain tiles' },
  { name: 'Wings', description: 'Can fly; ignores terrain obstacles' },
  { name: 'Pack Instinct', description: 'Gains strength when near same-species creatures' },
];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateHash(input: string): string {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h << 5) - h + input.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h).toString(36).slice(0, 8);
}

/** Pick a random trait from the pool, assigning a random value 1-10 and random dominance */
export function randomTrait(): CreatureTrait {
  const def = TRAIT_POOL[randInt(0, TRAIT_POOL.length - 1)];
  return {
    ...def,
    value: randInt(1, 10),
    dominant: Math.random() < 0.5,
  };
}

/** Create a deterministic hash from a set of traits */
export function generateGenomeHash(traits: CreatureTrait[]): string {
  const s = traits.map((t) => `${t.name}:${t.value}:${t.dominant ? 'D' : 'R'}`).join('|');
  return generateHash(s);
}

/** Determine if a genome combination is lethal */
export function isLethalCombo(a: CreatureTrait[], b: CreatureTrait[]): boolean {
  const map = new Map<string, CreatureTrait>();
  for (const t of a) map.set(t.name, t);
  for (const t of b) map.set(t.name, t);

  // Some hard-coded lethal combos
  if (map.has('Toxicity') && map.has('Bioluminescence') && map.get('Toxicity')!.value > 7) return true;
  if (map.has('Wings') && map.has('Burrowing') && map.get('Wings')!.value > 6 && map.get('Burrowing')!.value > 6) return true;
  if (map.has('Cold Resistance') && map.has('Heat Resistance') && map.get('Cold Resistance')!.value > 5 && map.get('Heat Resistance')!.value > 5) return true;

  return false;
}

/** Mix two creature samples to produce a new genome.
 *  Returns null if the combination is lethal. */
export function mixGenomes(sampleA: CreatureSample, sampleB: CreatureSample): CreatureGenome | null {
  const traits: CreatureTrait[] = [];
  const allNames = new Set<string>();
  for (const t of sampleA.traits) allNames.add(t.name);
  for (const t of sampleB.traits) allNames.add(t.name);

  // 5% chance of total lethal failure
  if (Math.random() < 0.05) return null;

  for (const name of allNames) {
    const ta = sampleA.traits.find((t) => t.name === name);
    const tb = sampleB.traits.find((t) => t.name === name);

    if (ta && tb) {
      // Both have the trait
      if (ta.dominant && tb.dominant) {
        // Both dominant: stronger one wins with bonus
        const winner = ta.value >= tb.value ? ta : tb;
        traits.push({ ...winner, value: Math.min(10, winner.value + randInt(0, 1)) });
      } else if (ta.dominant || tb.dominant) {
        // One dominant, one recessive: 70% dominant passes
        if (Math.random() < 0.7) {
          traits.push(ta.dominant ? ta : tb);
        } else {
          traits.push(ta.dominant ? tb : ta);
        }
      } else {
        // Both recessive: 30% chance either passes; otherwise drop
        if (Math.random() < 0.3) {
          traits.push(ta.value >= tb.value ? ta : tb);
        }
      }
    } else {
      // Only one parent has the trait
      const only = ta || tb!;
      if (only.dominant) {
        // Dominant: 70% chance to pass
        if (Math.random() < 0.7) traits.push({ ...only });
      } else {
        // Recessive: 30% chance to pass
        if (Math.random() < 0.3) traits.push({ ...only });
      }
    }
  }

  // 10% mutation: add a completely new trait
  if (Math.random() < 0.1) {
    const newTrait = randomTrait();
    // avoid duplicate names
    if (!traits.find((t) => t.name === newTrait.name)) {
      traits.push(newTrait);
    }
  }

  if (traits.length === 0) return null; // failed completely

  if (isLethalCombo(traits, [])) return null;

  return {
    id: `genome-${Date.now()}-${randInt(0, 9999)}`,
    parentA: sampleA.creatureId,
    parentB: sampleB.creatureId,
    traits,
    viability: Math.min(100, traits.reduce((s, t) => s + t.value, 0) * 3 + randInt(10, 30)),
    hash: generateGenomeHash(traits),
  };
}

/** Create a CodexEntry from a genome and the parent samples */
export function genomeToCodex(
  genome: CreatureGenome,
  sampleA: CreatureSample,
  sampleB: CreatureSample,
  planetId: string,
  biologistId: string,
  name: string
): CodexEntry {
  const typeNames = ['creature', 'plant'] as const;
  return {
    id: genome.id,
    name,
    type: 'creature',
    planetTypes: [],
    firstDiscoveredOn: planetId,
    discoveredBy: biologistId,
    dnaSequence: genome.hash,
    traits: genome.traits.map((t) => ({
      name: t.name,
      value: t.value,
      description: t.description,
    })),
    lore: `Synthesized hybrid of specimens #${sampleA.creatureTypeId} and #${sampleB.creatureTypeId}. Viability ${genome.viability}%. Created by biologist ${biologistId}.`,
    imageSeed: randInt(1, 100000),
  };
}

/** Generate a preview of what a mix might produce (does NOT consume samples).
 *  Returns a list of possible outcomes with probabilities. */
export function previewMix(sampleA: CreatureSample, sampleB: CreatureSample): {
  outcomes: { traits: CreatureTrait[]; probability: number; viability: number }[];
  lethalProbability: number;
} {
  const outcomes: { traits: CreatureTrait[]; probability: number; viability: number }[] = [];
  const n = 50; // simulate 50 times
  let lethalCount = 0;

  for (let i = 0; i < n; i++) {
    const genome = mixGenomes(sampleA, sampleB);
    if (!genome) {
      lethalCount++;
      continue;
    }
    const key = genome.traits.map((t) => `${t.name}:${t.value}`).join(',');
    const existing = outcomes.find((o) =>
      o.traits.map((t) => `${t.name}:${t.value}`).join(',') === key
    );
    if (existing) {
      existing.probability += 1;
    } else {
      outcomes.push({ traits: genome.traits, probability: 1, viability: genome.viability });
    }
  }

  return {
    outcomes: outcomes.map((o) => ({ ...o, probability: Math.round((o.probability / n) * 100) })).sort((a, b) => b.probability - a.probability),
    lethalProbability: Math.round((lethalCount / n) * 100),
  };
}
