// Masters of Orion 2 - Core Types

export type RaceTrait = 'Agressive' | 'Pacifist' | 'Expansionist' | 'Technologist' | 'Industrialist' | 'Ecologist' | 'Diplomat';

export type PlanetType = 'Toxic' | 'Radiated' | 'Barren' | 'Desert' | 'Tundra' | 'Ocean' | 'Terran' | 'Gaia';
export type PlanetSize = 'Tiny' | 'Small' | 'Medium' | 'Large' | 'Huge';
export type PlanetRichness = 'Ultra Poor' | 'Poor' | 'Abundant' | 'Rich' | 'Ultra Rich';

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
  buildings: Building[];
  gridCols: number;
  gridRows: number;
  gridMap?: (0 | 1 | 2 | 3)[][]; // 0=water, 1=grassland, 2=desert, 3=mountain
  creatures?: Creature[];
  creatureTerritories?: CreatureTerritory[];
  exploredMap?: boolean[][]; // fog of war: false = unexplored
  scanDrone?: ScanDrone;
}

export type BuildingSize = 1 | 4 | 6 | 8 | 9;

export interface BuildingType {
  id: string;
  name: string;
  size: BuildingSize;
  cost: number;
  maintenance: number;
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
  category: TechCategory;
  level: TechLevel;
  cost: number;
  description: string;
  effects: Record<string, number>;
  researched: boolean;
  researching: boolean;
  progress: number;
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
}

export type GameScreen = 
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
  | 'main-menu';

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
}
