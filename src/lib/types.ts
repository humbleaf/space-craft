// Space Craft (M³) — core game types

export type RaceTrait = 'Agressive' | 'Pacifist' | 'Expansionist' | 'Technologist' | 'Industrialist' | 'Ecologist' | 'Diplomat';

export type PlanetType = 'Toxic' | 'Radiated' | 'Barren' | 'Desert' | 'Tundra' | 'Ocean' | 'Terran' | 'Gaia';
export type PlanetSize = 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge';
export type PlanetRichness = 'Ultra Poor' | 'Poor' | 'Abundant' | 'Rich' | 'Ultra Rich';

export interface BuildProgress {
  id: string;
  buildingTypeId: string;
  targetX: number;
  targetY: number;
  progress: number;
  rate: number;
  costTotal: number;
  costSpent: number;
  status: 'building' | 'paused' | 'completed';
  startedAt: number;
}

export type LabSpecialization = 'biology' | 'physics' | null;

// ── Mixology / Gene Wars hybrids ───────────────────────────────

export type HybridTag =
  | 'aerial'
  | 'aquatic'
  | 'burrower'
  | 'photic'
  | 'toxic'
  | 'crystalline'
  | 'pack'
  | 'apex'
  | 'symbiote'
  | 'mimic'
  | 'thermal'
  | 'cryo'
  | 'silicate'
  | 'fungal'
  | 'psionic';

export type HybridTier = 1 | 2 | 3 | 4 | 5;

export interface HybridUnlocks {
  techId?: string;
  buildingId?: string;
  shipPartId?: string;
  lore?: string;
}

export interface HybridDeployEffect {
  kind: 'planet' | 'empire';
  description: string;
  modifiers: Record<string, number>;
}

/** Synthesized creature instance awaiting release / deploy / vault. */
export interface HybridInstance {
  id: string;
  hybridTypeId: string;
  planetId: string;
  createdAt: number;
  status: 'incubating' | 'caged' | 'released' | 'deployed' | 'vaulted';
  incubationProgress?: number;
  parentSampleHashes: [string, string];
  parentTypeIds: [string, string];
  deployedSlot?: string;
}

export interface PlanetMixBonuses {
  productionMult?: number;
  researchMult?: number;
  shieldsMult?: number;
  foodMult?: number;
}

export interface ResearchProject {
  id: string;
  name: string;
  category: 'biology' | 'physics' | 'general';
  progress: number;
  cost: number;
  timeSeconds: number;
  effect: string;
  prerequisites: string[];
  requiresSamples: boolean;
  completed: boolean;
}

export interface ResearchLabData {
  level: number;
  specialization: LabSpecialization;
  upgradeProgress: number;
  upgradeCost: number;
  unlockedTechs: string[];
  activeProjects: ResearchProject[];
  completedProjects: string[];
  specimenInventory?: CreatureSample[];
  discoveredCreatures?: string[];
  codexEntries?: CodexEntry[];
}

export interface CreatureTrait {
  name: string;
  value: number;
  description: string;
}

export interface CreatureSample {
  creatureId: string;
  creatureTypeId: string;
  dnaHash: string;
  traits: CreatureTrait[];
  quality: number;
  collectedAt: number;
}

export interface MixingJob {
  id: string;
  parentTypeA: string;
  parentTypeB: string;
  physicistId: string;
  /** Progress 0–100 toward completion */
  progress: number;
  durationSeconds: number;
  rolledOutcomeTypeId: string;
  consumedSamples: CreatureSample[];
  creditsPaid: number;
}

export interface CreatureGenome {
  id: string;
  parentA: string;
  parentB: string;
  traits: CreatureTrait[];
  viability: number;
  hash: string;
}

export interface Biologist {
  id: string;
  name: string;
  level: number;
  xp: number;
  currentPlanetId: string;
  status: 'idle' | 'collecting' | 'walking' | 'studying' | 'following';
  samples: CreatureSample[];
  discoveredCreatures: string[];
  currentTarget: string | null;
  followTarget?: string | null;
  x: number;
  y: number;
  path?: { x: number; y: number }[];
  pathIndex?: number;
  studyTimer?: number;
}

export interface Physicist {
  id: string;
  name: string;
  level: number;
  xp: number;
  currentPlanetId: string;
  status: 'idle' | 'researching' | 'mixing';
  currentProject: string | null;
  /** When status is mixing, ties physicist to an active splice job */
  mixingJobId?: string | null;
}

export interface CodexEntry {
  id: string;
  name: string;
  /** 'creature' = field-studied fauna; 'hybrid' = lab synthesis */
  type: string;
  planetTypes: PlanetType[];
  firstDiscoveredOn: string;
  discoveredBy: string;
  dnaSequence: string;
  traits: { name: string; value: number; description: string }[];
  lore: string;
  imageSeed: number;
  /** Species id from CREATURE_CATALOG or HYBRID_CATALOG (for mixology parents). */
  speciesTypeId?: string;
  /** For hybrid codex rows: parent species ids. */
  lineageParentTypeIds?: [string, string];
  /** Creature instance on the planet map (field study in progress). */
  creatureInstanceId?: string;
  /** 0–100 while a biologist is actively studying; omit or 100 when catalogued. */
  fieldResearchProgress?: number;
  /** False = still observing; true/undefined = finalized in codex. */
  fieldResearchComplete?: boolean;
}

export interface Planet {
  id: string;
  name: string;
  starId: string;
  orbit: number;
  type: PlanetType;
  size: PlanetSize;
  richness: PlanetRichness;
  population: number;
  maxPopulation: number;
  factories: number;
  maxFactories: number;
  production: number;
  research: number;
  owner: string | null;
  shield: number;
  missileBases: number;
  hasStargate: boolean;
  hasScanner: boolean;
  terraformLevel: number;
  taxRate: number;
  ecoSpending: number;
  indSpending: number;
  resSpending: number;
  food: number;
  pollution: number;
  growthRate: number;
  buildQueue: BuildQueueItem[];
  planetBuildQueue: PlanetBuildQueueItem[];
  buildProgress?: BuildProgress[];
  buildings: Building[];
  researchLab?: ResearchLabData;
  biologists?: Biologist[];
  physicists?: Physicist[];
  codex?: CodexEntry[];
  gridCols: number;
  gridRows: number;
  gridMap?: (0 | 1 | 2 | 3)[][]; // 0=water, 1=grassland, 2=desert, 3=mountain
  creatures?: Creature[];
  creatureTerritories?: CreatureTerritory[];
  exploredMap?: boolean[][]; // fog of war: false = unexplored
  fogProgress?: number[][];
  scanDrone?: ScanDrone;
  scanDrones?: ScanDrone[];
  hybrids?: HybridInstance[];
  mixingJobs?: MixingJob[];
  /** Stacking passive modifiers from stationed hybrid deployments (gene lab). */
  mixBonuses?: PlanetMixBonuses;
}

export type BuildingSize = 1 | 4 | 6 | 8 | 9;

export interface BuildingType {
  id: string;
  name: string;
  size: BuildingSize;
  cost: number;
  maintenance: number;
  buildTimeSeconds?: number;
  prerequisite?: string | null;
  effects: Record<string, number>;
  description: string;
  color: string;
}

export interface Building {
  id: string;
  typeId: string;
  x: number;
  y: number;
}

export interface PlanetBuildQueueItem {
  id: string;
  buildingTypeId: string;
  targetX: number;
  targetY: number;
  turnsRemaining: number;
  totalTurns: number;
  bcInvested: number;
  bcTotal: number;
}

export interface BuildQueueItem {
  id: string;
  designId: string;
  turnsRemaining: number;
  totalTurns: number;
  bcInvested: number;
  bcTotal: number;
}

export interface StarSystem {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  color: string;
  size: number;
  planets: Planet[];
  wormholeTo: string | null;
  nebulaType: string | null;
  owner: string | null;
}

export type TechCategory = 'Computer' | 'Construction' | 'ForceField' | 'Planetology' | 'Propulsion' | 'Weapon';
export type TechLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface Technology {
  id: string;
  name: string;
  category: TechCategory | string;
  level: TechLevel;
  cost: number;
  description: string;
  effects: Record<string, number>;
  researched: boolean;
  researching: boolean;
  progress: number;
  icon?: string;
  prerequisites?: string[];
  unlocks?: { features?: string[]; buildings?: string[] };
}

export type ShipClass = 'Frigate' | 'Destroyer' | 'Cruiser' | 'Battleship' | 'Titan' | 'DoomStar';
export type ShipRole = 'Scout' | 'Colony' | 'Combat' | 'Bomber' | 'Transport';

export interface ShipDesign {
  id: string;
  name: string;
  class: ShipClass;
  role: ShipRole;
  hullPoints: number;
  shields: number;
  beamDefense: number;
  missileDefense: number;
  speed: number;
  range: number;
  weapons: WeaponSlot[];
  specials: string[];
  cost: number;
  maintenance: number;
  spaceUsed: number;
  spaceTotal: number;
  requiredTechs?: string[];
}

export interface WeaponSlot {
  type: string;
  count: number;
  damage: number;
  range: number;
}

export interface Ship {
  id: string;
  designId: string;
  owner: string;
  name: string;
  x: number;
  y: number;
  z: number;
  rotation?: [number, number, number];
  destination: string | null;
  eta: number;
  hp: number;
  maxHp: number;
  shields: number;
  maxShields: number;
  experience: number; // 0-100
  status: 'idle' | 'moving' | 'combat' | 'patrol';
}

export interface Leader {
  id: string;
  name: string;
  race: string;
  skills: LeaderSkill[];
  assignedTo: string | null; // planet or ship id
  level: number;
  xp: number;
}

export interface LeaderSkill {
  name: string;
  bonus: number; // percentage
}

export interface Empire {
  id: string;
  name: string;
  race: string;
  color: string;
  credits: number;
  bcPerTurn: number;
  researchPoints: number;
  rpPool?: number;
  researchingTechId?: string | null;
  researchingProgress?: number;
  planets: string[];
  ships: string[];
  technologies: string[];
  shipDesigns: string[];
  leaders: string[];
  relations: Record<string, number>;
  personality: RaceTrait;
  government: 'Dictatorship' | 'Democracy' | 'Feudal' | 'Confederation' | 'Unification' | 'GalacticFederation';
  taxRate: number;
  spying: number;
}

export interface Creature {
  id: string;
  typeId: string;
  name: string;
  x: number;
  y: number;
  size: number;        // width/height in grid cells (1, 2, 3...)
  territoryId: string;
  planetId: string;
  stats: {
    health: number;
    maxHealth: number;
    speed: number;
    strength: number;
    defense: number;
    aggression: number;
  };
  description: string;
  studied?: boolean;
  studiedBy?: string;
  studyProgress?: number;
  /** Splice parents — used for procedural map portrait (lab release / deploy). */
  lineageParentTypeIds?: [string, string];
  /** Per-instance seed for procedural icon variation. */
  iconSeed?: number;
  labOrigin?: 'release' | 'deploy';
}

export interface CreatureTerritory {
  id: string;
  planetId: string;
  typeId: string; // creature type that rules this territory
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  terrainType: 0 | 1 | 2 | 3;
}

export interface ScanDrone {
  x: number;
  y: number;
  pathStep: number; // index in spiral path
  cycleCount: number; // how many full spiral layers completed
  range: number; // exploration radius in grid cells
  active: boolean;
  path?: { x: number; y: number }[];
}

export type GameScreen =
  | 'main-menu'
  | 'galaxy'
  | 'colony'
  | 'planet-view'
  | 'research'
  | 'ship-design'
  | 'fleet'
  | 'diplomacy'
  | 'leaders'
  | 'council'
  | 'turn-processing'
  | 'pilot';

export interface PilotSession {
  shipId: string;
  localOrigin: { x: number; y: number; z: number };
  hostSystemId: string | null;
  homePlanetIndex: number;
  homePlanetWorld: [number, number, number];
  spawnLocal: [number, number, number];
  orbitRadius: number;
  orbitAltitude: number;
}

export interface PilotExitSnapshot {
  localPosition: [number, number, number];
  rotation: [number, number, number];
}

export interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  duration: number;
}

export interface GameState {
  turn: number;
  screen: GameScreen;
  selectedSystem: string | null;
  selectedPlanet: string | null;
  selectedShip: string | null;
  selectedShips: string[];
  discoveredSystems: string[];
  discoveredPlanets: string[];
  viewedSystem: string | null;
  galaxySize: 'Small' | 'Medium' | 'Large' | 'Huge';
  difficulty: 'Easy' | 'Normal' | 'Hard' | 'Impossible';
  gameStarted: boolean;
  
  // Entities
  systems: StarSystem[];
  empires: Empire[];
  ships: Ship[];
  technologies: Technology[];
  shipDesigns: ShipDesign[];
  leaders: Leader[];
  
  // Player
  playerId: string;
  
  // UI State
  zoom: number;
  cameraTarget: [number, number, number];
  showGrid: boolean;
  showRange: boolean;
  showNames: boolean;
  showTradeRoutes: boolean;

  // Building catalog
  buildingTypes: BuildingType[];

  // Notifications
  toasts: Toast[];

  // Pilot mode
  pilotedShipId: string | null;
  pilotSession: PilotSession | null;
}
