// src/lib/economy.ts -- M3 planet economy calculations

import { Planet, PlanetType, PlanetRichness, Empire } from './types';

// Planet type food production multiplier
const FOOD_BONUS: Record<PlanetType, number> = {
  Toxic: 0.2,
  Radiated: 0.3,
  Barren: 0.5,
  Desert: 0.7,
  Tundra: 0.9,
  Ocean: 1.2,
  Terran: 1.5,
  Gaia: 2.0,
};

// Mineral richness multiplier for industry/income
const RICH_MULT: Record<PlanetRichness, number> = {
  'Ultra Poor': 0.5,
  Poor: 1.0,
  Abundant: 1.5,
  Rich: 2.0,
  'Ultra Rich': 3.0,
};

export interface PlanetTurnResult {
  income: number;
  research: number;
  factoriesBuilt: number;
  popChange: number;
}

/**
 * Process one turn of economy for a single planet.
 * Returns deltas that should be applied to the empire.
 */
export function processPlanetTurn(planet: Planet): PlanetTurnResult {
  const foodBonus = FOOD_BONUS[planet.type];
  const richMult = RICH_MULT[planet.richness];
  const pop = planet.population;

  // ---- Food ----
  // ecoSpending is % of population working farms
  // Each farmer produces foodBonus units per pop
  const foodProduced = pop * (planet.ecoSpending / 100) * foodBonus;
  planet.food = foodProduced;

  // ---- Population change ----
  let popChange = 0;
  const foodPerCapita = foodProduced / Math.max(pop, 0.1);
  if (foodPerCapita >= 1.0) {
    // Fully fed - slow growth
    popChange = 0.1 * foodBonus;
    planet.population = Math.min(planet.population + popChange, planet.maxPopulation);
  } else if (foodPerCapita >= 0.5) {
    // Underfed - no change
    popChange = 0;
  } else if (foodPerCapita >= 0.2) {
    // Starving - slight decline
    popChange = -0.05;
    planet.population = Math.max(planet.population + popChange, 0.5);
  } else {
    // Severe famine - decline
    popChange = -0.15;
    planet.population = Math.max(planet.population + popChange, 0.25);
  }

  // ---- Income (BC) ----
  // Each person pays tax. Rich planets pay more.
  const baseIncome = pop * richMult * 2; // base per pop = 2 BC
  const income = baseIncome + (planet.factories * richMult * 0.5);

  // ---- Research (RP) ----
  // resSpending % of population in labs. Richer planets = better labs.
  const research = pop * (planet.resSpending / 100) * richMult;

  // ---- Industrial Production ----
  // indSpending % of pop/factories work on industry
  const production = (pop + planet.factories) * (planet.indSpending / 100) * richMult;
  planet.production = production;

  // ---- Factory auto-build ----
  // Build factories using production. Cost = 5 BC per factory.
  let factoriesBuilt = 0;
  if (planet.factories < planet.maxFactories && production > 0) {
    const factoryBuildRate = production * 0.3; // 30% of prod goes to new factories
    if (factoryBuildRate >= 5) {
      const possible = Math.floor(factoryBuildRate / 5);
      factoriesBuilt = Math.min(possible, planet.maxFactories - planet.factories);
      planet.factories += factoriesBuilt;
    }
  }

  // Excess production converts to minor income
  const excessIncome = (production - factoriesBuilt * 5) * 0.1;

  return {
    income: Math.round((income + excessIncome) * 10) / 10,
    research: Math.round(research * 10) / 10,
    factoriesBuilt,
    popChange: Math.round(popChange * 100) / 100,
  };
}

/** Calculate colony output preview without mutation. */
export function previewPlanetOutput(planet: Planet, eco: number, ind: number, res: number) {
  const foodBonus = FOOD_BONUS[planet.type];
  const richMult = RICH_MULT[planet.richness];
  const pop = planet.population;

  const food = pop * (eco / 100) * foodBonus;
  const income = pop * richMult * 2 + planet.factories * richMult * 0.5;
  const research = pop * (res / 100) * richMult;
  const production = (pop + planet.factories) * (ind / 100) * richMult;

  return {
    food: Math.round(food * 10) / 10,
    income: Math.round(income * 10) / 10,
    research: Math.round(research * 10) / 10,
    production: Math.round(production * 10) / 10,
    status: food >= pop ? 'Growing' : food >= pop * 0.5 ? 'Stable' : 'Starving',
  };
}

/** Normalize three spending values so they sum to <= 100, scaling proportionally. */
export function normalizeSpending(eco: number, ind: number, res: number): [number, number, number] {
  const total = eco + ind + res;
  if (total <= 100) return [Math.max(0, eco), Math.max(0, ind), Math.max(0, res)];
  const scale = 100 / total;
  return [
    Math.max(0, Math.round(eco * scale)),
    Math.max(0, Math.round(ind * scale)),
    Math.max(0, Math.round(res * scale)),
  ];
}

/** Sum economy across all owned planets for empire HUD. */
export function sumEmpireEconomy(planets: Planet[]): { income: number; research: number } {
  let income = 0;
  let research = 0;
  for (const p of planets) {
    const richMult = RICH_MULT[p.richness];
    income += p.population * richMult * 2 + p.factories * richMult * 0.5;
    research += p.population * (p.resSpending / 100) * richMult;
  }
  return {
    income: Math.round(income * 10) / 10,
    research: Math.round(research * 10) / 10,
  };
}
