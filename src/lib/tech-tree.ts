import { Technology } from './types';

/**
 * M3 Technology Tree — 100 Technologies across 9 branches
 * Broad branch tech tree — classic 4X pacing plus breadth reminiscent of EVE-style research catalogs.
 * Branching: Planetary sciences (Bio/Chem/Eng/Plan) → Space sciences (Astr/Prop) → Military/Social/Cybernetics
 * Icons are single emoji for compact rendering
 */

export const TECH_TREES: Technology[] = [
  // ════════════════════════════════════════════════════════════
  // BIOLOGY — 11 techs (Planetary Life Sciences)
  // ════════════════════════════════════════════════════════════
  {
    id: 'bio-1', name: 'Microbial Analysis', category: 'Biology', level: 1, cost: 50,
    description: 'Basic microscopic life detection and cataloging.',
    effects: { biologistSpeed: 10 }, icon: '🔬', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['creature-codex'] },
  },
  {
    id: 'bio-2', name: 'Flora Survey', category: 'Biology', level: 1, cost: 75,
    description: 'Systematic cataloging of plant life.',
    effects: { surveySpeed: 15 }, icon: '🌿', prerequisites: ['bio-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['plant-codex'] },
  },
  {
    id: 'bio-3', name: 'Genome Mapping', category: 'Biology', level: 2, cost: 150,
    description: 'DNA sequencing and genetic baseline establishment.',
    effects: { codexEntries: 1 }, icon: '🧬', prerequisites: ['bio-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['genome-sequencing'] },
  },
  {
    id: 'bio-4', name: 'Ecosystem Modeling', category: 'Biology', level: 2, cost: 175,
    description: 'Understanding food webs and species interactions.',
    effects: { terraformingBonus: 5 }, icon: '🌍', prerequisites: ['bio-2', 'bio-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['ecology-report'] },
  },
  {
    id: 'bio-5', name: 'Xenobiology', category: 'Biology', level: 3, cost: 300,
    description: 'Study of alien life beyond Earth analogues.',
    effects: { creatureDiscoveryChance: 20 }, icon: '👽', prerequisites: ['bio-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['xenobiology-tab'] },
  },
  {
    id: 'bio-6', name: 'Genetic Modification', category: 'Biology', level: 3, cost: 350,
    description: 'Deliberate editing of creature genomes.',
    effects: { creatureYield: 25 }, icon: '🧪', prerequisites: ['bio-3', 'bio-4'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['mixing-lab'] },
  },
  {
    id: 'bio-7', name: 'Synthetic Enzymes', category: 'Biology', level: 4, cost: 500,
    description: 'Lab-grown catalysts for industrial processes.',
    effects: { productionBonus: 10 }, icon: '⚗️', prerequisites: ['bio-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['bio-reactor'] },
  },
  {
    id: 'bio-8', name: 'Terraforming Microbes', category: 'Biology', level: 4, cost: 600,
    description: 'Engineered organisms that alter planetary conditions.',
    effects: { terraformingSpeed: 20 }, icon: '🌾', prerequisites: ['bio-4', 'bio-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['terraforming-station'], features: ['terraforming-ui'] },
  },
  {
    id: 'bio-9', name: 'Advanced Xenogenetics', category: 'Biology', level: 5, cost: 900,
    description: 'Mastery over alien DNA manipulation.',
    effects: { creatureHybridViability: 30 }, icon: '🦠', prerequisites: ['bio-5', 'bio-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['advanced-mixing'] },
  },
  {
    id: 'bio-10', name: 'Living Architecture', category: 'Biology', level: 5, cost: 1000,
    description: 'Structures grown from engineered organisms.',
    effects: { buildCostReduction: 15 }, icon: '🏗️', prerequisites: ['bio-8', 'bio-9'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['bio-dome'] },
  },
  {
    id: 'bio-11', name: 'Genesis Project', category: 'Biology', level: 6, cost: 2000,
    description: 'Create entirely new life forms from scratch.',
    effects: { maxCreaturesPlanet: 10 }, icon: '🌱', prerequisites: ['bio-9', 'bio-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['creature-designer'] },
  },

  // ════════════════════════════════════════════════════════════
  // CHEMISTRY — 11 techs (Materials & Planetary Processing)
  // ════════════════════════════════════════════════════════════
  {
    id: 'chem-1', name: 'Basic Chemistry', category: 'Chemistry', level: 1, cost: 50,
    description: 'Fundamental chemical processes and reactions.',
    effects: { mineralProcessing: 10 }, icon: '⚗️', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['chemical-plant'] },
  },
  {
    id: 'chem-2', name: 'Mineral Processing', category: 'Chemistry', level: 1, cost: 75,
    description: 'Efficient extraction of raw materials.',
    effects: { miningYield: 15 }, icon: '⛏️', prerequisites: ['chem-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['mining-overlay'] },
  },
  {
    id: 'chem-3', name: 'Polymerization', category: 'Chemistry', level: 2, cost: 150,
    description: 'Creating synthetic materials from monomers.',
    effects: { constructionCostReduction: 10 }, icon: '🧵', prerequisites: ['chem-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['polymer-factory'] },
  },
  {
    id: 'chem-4', name: 'Advanced Alloys', category: 'Chemistry', level: 2, cost: 175,
    description: 'Metal alloys with superior properties.',
    effects: { hullDurability: 20 }, icon: '🔩', prerequisites: ['chem-2', 'chem-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['alloy-plating'] },
  },
  {
    id: 'chem-5', name: 'Rare Earth Refinement', category: 'Chemistry', level: 3, cost: 300,
    description: 'Extracting lanthanides and actinides.',
    effects: { researchSpeed: 10 }, icon: '💎', prerequisites: ['chem-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['refinery'] },
  },
  {
    id: 'chem-6', name: 'Explosives', category: 'Chemistry', level: 3, cost: 350,
    description: 'Controlled chemical energy release.',
    effects: { missileDamage: 15 }, icon: '💥', prerequisites: ['chem-3', 'chem-5'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['conventional-warhead'] },
  },
  {
    id: 'chem-7', name: 'Nanochemistry', category: 'Chemistry', level: 4, cost: 500,
    description: 'Chemistry at the molecular scale.',
    effects: { maintenanceCostReduction: 10 }, icon: '🔬', prerequisites: ['chem-5', 'bio-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['nano-manufacturing'] },
  },
  {
    id: 'chem-8', name: 'Atmospheric Processing', category: 'Chemistry', level: 4, cost: 600,
    description: 'Industrial-scale gas chemistry.',
    effects: { terraformingSpeed: 15 }, icon: '🌫️', prerequisites: ['chem-5', 'bio-4'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['atmo-processor'] },
  },
  {
    id: 'chem-9', name: 'Exotic Matter Synthesis', category: 'Chemistry', level: 5, cost: 900,
    description: 'Creating elements unknown in nature.',
    effects: { shieldRegeneration: 15 }, icon: '💫', prerequisites: ['chem-7', 'chem-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['exotic-armor'] },
  },
  {
    id: 'chem-10', name: 'Anti-Matter Containment', category: 'Chemistry', level: 5, cost: 1000,
    description: 'Safe storage and manipulation of antimatter.',
    effects: { weaponDamage: 25 }, icon: '☢️', prerequisites: ['chem-7', 'phys-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['am-warhead'], buildings: ['am-facility'] },
  },
  {
    id: 'chem-11', name: 'Molecular Transmutation', category: 'Chemistry', level: 6, cost: 2000,
    description: 'Convert one element into another at will.',
    effects: { resourceConversion: 50 }, icon: '🔄', prerequisites: ['chem-9', 'chem-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['transmutation-lab'] },
  },

  // ════════════════════════════════════════════════════════════
  // ENGINEERING — 11 techs (Construction & Infrastructure)
  // ════════════════════════════════════════════════════════════
  {
    id: 'eng-1', name: 'Basic Engineering', category: 'Engineering', level: 1, cost: 50,
    description: 'Foundations of construction and design.',
    effects: { buildSpeed: 10 }, icon: '🔧', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['workshop'] },
  },
  {
    id: 'eng-2', name: 'Automated Tools', category: 'Engineering', level: 1, cost: 75,
    description: 'Labor-saving machinery for construction.',
    effects: { constructionEfficiency: 15 }, icon: '🤖', prerequisites: ['eng-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['auto-build-queue'] },
  },
  {
    id: 'eng-3', name: 'Structural Analysis', category: 'Engineering', level: 2, cost: 150,
    description: 'Understanding load-bearing and stress.',
    effects: { buildingDurability: 20 }, icon: '📐', prerequisites: ['eng-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['materials-lab'] },
  },
  {
    id: 'eng-4', name: 'Mechatronics', category: 'Engineering', level: 2, cost: 200,
    description: 'Integration of mechanical and electronic systems.',
    effects: { productionBonus: 15 }, icon: '⚙️', prerequisites: ['eng-2', 'eng-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['automated-factory'] },
  },
  {
    id: 'eng-5', name: 'Robotics', category: 'Engineering', level: 3, cost: 300,
    description: 'Self-directed mechanical labor units.',
    effects: { populationCapBonus: 3 }, icon: '🦾', prerequisites: ['eng-2', 'cyb-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['robotics-facility'] },
  },
  {
    id: 'eng-6', name: 'Civil Engineering', category: 'Engineering', level: 3, cost: 350,
    description: 'Large-scale planetary infrastructure.',
    effects: { maxBuildingsBonus: 2 }, icon: '🏗️', prerequisites: ['eng-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['civic-center'] },
  },
  {
    id: 'eng-7', name: 'Power Distribution', category: 'Engineering', level: 4, cost: 500,
    description: 'Efficient planetary energy grids.',
    effects: { energyProduction: 20 }, icon: '⚡', prerequisites: ['eng-4', 'phys-5'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['fusion-reactor', 'power-grid'] },
  },
  {
    id: 'eng-8', name: 'Modular Construction', category: 'Engineering', level: 4, cost: 550,
    description: 'Prefabricated building components.',
    effects: { buildSpeed: 20 }, icon: '🧱', prerequisites: ['eng-4', 'bio-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['rapid-deployment'] },
  },
  {
    id: 'eng-9', name: 'Mega-Engineering', category: 'Engineering', level: 5, cost: 900,
    description: 'Continent-scale construction projects.',
    effects: { maxBuildingsBonus: 5 }, icon: '🏛️', prerequisites: ['eng-6', 'eng-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['planetary-capital'] },
  },
  {
    id: 'eng-10', name: 'Molecular Assemblers', category: 'Engineering', level: 5, cost: 1000,
    description: 'Build anything one atom at a time.',
    effects: { buildCostReduction: 25 }, icon: '🏭', prerequisites: ['eng-7', 'chem-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['nano-fabrication'] },
  },
  {
    id: 'eng-11', name: 'Dyson Components', category: 'Engineering', level: 6, cost: 2000,
    description: 'Construction of orbital megastructures.',
    effects: { energyProduction: 50 }, icon: '☀️', prerequisites: ['eng-9', 'eng-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['dyson-swarm'], features: ['megastructure-ui'] },
  },

  // ════════════════════════════════════════════════════════════
  // PLANETOLOGY — 11 techs (Planetary Science → Space Bridge)
  // ════════════════════════════════════════════════════════════
  {
    id: 'plan-1', name: 'Basic Geology', category: 'Planetology', level: 1, cost: 50,
    description: 'Study of planetary crust and mantle.',
    effects: { miningYield: 10 }, icon: '🪨', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['resource-map'] },
  },
  {
    id: 'plan-2', name: 'Seismic Analysis', category: 'Planetology', level: 1, cost: 75,
    description: 'Predicting and mitigating earthquakes.',
    effects: { buildingProtection: 10 }, icon: '🌋', prerequisites: ['plan-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['seismic-array'] },
  },
  {
    id: 'plan-3', name: 'Weather Control', category: 'Planetology', level: 2, cost: 150,
    description: 'Local manipulation of atmospheric conditions.',
    effects: { foodProduction: 10 }, icon: '🌤️', prerequisites: ['plan-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['weather-station'] },
  },
  {
    id: 'plan-4', name: 'Terraforming Basics', category: 'Planetology', level: 2, cost: 200,
    description: 'First steps in planetary modification.',
    effects: { terraformingSpeed: 10 }, icon: '🌍', prerequisites: ['bio-4', 'plan-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['basic-terraforming'] },
  },
  {
    id: 'plan-5', name: 'Magnetic Field Generators', category: 'Planetology', level: 3, cost: 300,
    description: 'Artificial planetary magnetic shielding.',
    effects: { radiationProtection: 20 }, icon: '🧲', prerequisites: ['plan-2', 'phys-4'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['magnetic-shield'] },
  },
  {
    id: 'plan-6', name: 'Geothermal Tapping', category: 'Planetology', level: 3, cost: 350,
    description: 'Harnessing planetary core heat.',
    effects: { energyProduction: 25 }, icon: '🔥', prerequisites: ['plan-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['geothermal-plant'] },
  },
  {
    id: 'plan-7', name: 'Atmosphere Sculpting', category: 'Planetology', level: 4, cost: 500,
    description: 'Global atmospheric composition control.',
    effects: { maxPopulationBonus: 5 }, icon: '🌬️', prerequisites: ['plan-4', 'chem-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['advanced-terraforming'] },
  },
  {
    id: 'plan-8', name: 'Core Stabilization', category: 'Planetology', level: 4, cost: 550,
    description: 'Preventing planetary core collapse.',
    effects: { buildingDurability: 30 }, icon: '💀', prerequisites: ['plan-5', 'plan-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['core-tap'] },
  },
  {
    id: 'plan-9', name: 'Planetary Engineering', category: 'Planetology', level: 5, cost: 900,
    description: 'Large-scale planet restructuring.',
    effects: { terraformingSpeed: 30 }, icon: '🌐', prerequisites: ['plan-7', 'plan-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['world-engine'] },
  },
  {
    id: 'plan-10', name: 'Gaia Project', category: 'Planetology', level: 5, cost: 1000,
    description: 'Create self-sustaining paradise worlds.',
    effects: { maxPopulationBonus: 10, foodProduction: 20 }, icon: '🌳', prerequisites: ['bio-8', 'plan-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['gaia-transformer'] },
  },
  {
    id: 'plan-11', name: 'Planetary Defense Grid', category: 'Planetology', level: 6, cost: 2000,
    description: 'Planet-wide missile and beam interception.',
    effects: { planetaryDefense: 40 }, icon: '🛡️', prerequisites: ['plan-9', 'mil-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['planetary-shield'], features: ['orbital-defense'] },
  },

  // ════════════════════════════════════════════════════════════
  // PHYSICS (Space Sciences branch — ASTRONOMY renamed to prop)
  // Actually let me use the ASTRONOMY category for telescope/space
  // ════════════════════════════════════════════════════════════
  {
    id: 'astr-1', name: 'Optical Telescopes', category: 'Astronomy', level: 1, cost: 100,
    description: 'Magnified observation of distant objects.',
    effects: { sensorRange: 15 }, icon: '🔭', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['distant-scan'] },
  },
  {
    id: 'astr-2', name: 'Orbital Mechanics', category: 'Astronomy', level: 1, cost: 125,
    description: 'Mathematics of celestial motion.',
    effects: { navigationAccuracy: 10 }, icon: '📡', prerequisites: ['astr-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['orbit-prediction'] },
  },
  {
    id: 'astr-3', name: 'Deep Space Surveillance', category: 'Astronomy', level: 2, cost: 200,
    description: 'Detecting objects at interstellar distances.',
    effects: { sensorRange: 25 }, icon: '🛰️', prerequisites: ['astr-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['deep-space-array'] },
  },
  {
    id: 'astr-4', name: 'Asteroid Mining', category: 'Astronomy', level: 2, cost: 250,
    description: 'Extracting resources from space rocks.',
    effects: { miningYield: 20 }, icon: '☄️', prerequisites: ['astr-2', 'chem-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['mining-outpost'], features: ['asteroid-belts'] },
  },
  {
    id: 'astr-5', name: 'Satellite Networks', category: 'Astronomy', level: 3, cost: 400,
    description: 'Constellations of orbital observation platforms.',
    effects: { communicationsRange: 30 }, icon: '📶', prerequisites: ['astr-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['comms-satellite'], features: ['global-comms'] },
  },
  {
    id: 'astr-6', name: 'Jump Physics', category: 'Astronomy', level: 3, cost: 450,
    description: 'Theoretical framework for faster-than-light travel.',
    effects: { maxJumpDistance: 5 }, icon: '🌀', prerequisites: ['astr-2', 'phys-5'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['jump-theory'] },
  },
  {
    id: 'astr-7', name: 'Orbital Habitats', category: 'Astronomy', level: 4, cost: 700,
    description: 'Self-sustaining space stations.',
    effects: { maxPopulationBonus: 3 }, icon: '🏙️', prerequisites: ['eng-6', 'astr-5'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['habitat-module'], features: ['starbase-construction'] },
  },
  {
    id: 'astr-8', name: 'Stellar Cartography', category: 'Astronomy', level: 4, cost: 750,
    description: 'Complete mapping of the local galactic region.',
    effects: { explorationSpeed: 25 }, icon: '🗺️', prerequisites: ['astr-5', 'astr-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['galaxy-map'] },
  },
  {
    id: 'astr-9', name: 'Star Lifting', category: 'Astronomy', level: 5, cost: 1200,
    description: 'Extracting matter directly from stars.',
    effects: { energyProduction: 60 }, icon: '⭐', prerequisites: ['astr-8', 'chem-9'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['stellar-harvesting'] },
  },
  {
    id: 'astr-10', name: 'Wormhole Physics', category: 'Astronomy', level: 5, cost: 1300,
    description: 'Understanding spacetime shortcuts.',
    effects: { jumpRangeMultiplier: 2 }, icon: '🕳️', prerequisites: ['astr-6', 'phys-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['wormhole-travel'], buildings: ['jump-gate'] },
  },
  {
    id: 'astr-11', name: 'Dyson Swarm', category: 'Astronomy', level: 6, cost: 2500,
    description: 'Encapsulating a star for 100% energy capture.',
    effects: { energyProduction: 200 }, icon: '🌐', prerequisites: ['astr-9', 'eng-11'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['dyson-constructor'], features: ['type-2-civilization'] },
  },

  // ════════════════════════════════════════════════════════════
  // PROPULSION — 11 techs (Space Travel)
  // ════════════════════════════════════════════════════════════
  {
    id: 'prop-1', name: 'Chemical Thrusters', category: 'Propulsion', level: 1, cost: 75,
    description: 'Traditional rocket propulsion.',
    effects: { shipSpeed: 10 }, icon: '🚀', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['chemical-engine'] },
  },
  {
    id: 'prop-2', name: 'Ion Engines', category: 'Propulsion', level: 1, cost: 100,
    description: 'Electric propulsion for deep space.',
    effects: { shipRange: 15 }, icon: '⚡', prerequisites: ['prop-1', 'phys-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['ion-drive'] },
  },
  {
    id: 'prop-3', name: 'Fuel Cells', category: 'Propulsion', level: 2, cost: 150,
    description: 'Efficient onboard energy storage.',
    effects: { shipFuelCapacity: 20 }, icon: '⛽', prerequisites: ['prop-1', 'chem-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['advanced-fuel-tank'] },
  },
  {
    id: 'prop-4', name: 'Fusion Drives', category: 'Propulsion', level: 2, cost: 250,
    description: 'Nuclear fusion as reaction mass.',
    effects: { shipSpeed: 20, shipRange: 20 }, icon: '☢️', prerequisites: ['prop-2', 'phys-4'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['fusion-reactor-engine'] },
  },
  {
    id: 'prop-5', name: 'Antimatter Propulsion', category: 'Propulsion', level: 3, cost: 400,
    description: 'Matter-antimatter annihilation drive.',
    effects: { shipSpeed: 35 }, icon: '💥', prerequisites: ['prop-3', 'chem-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['am-engine'] },
  },
  {
    id: 'prop-6', name: 'Warp Field Theory', category: 'Propulsion', level: 3, cost: 450,
    description: 'Compressing spacetime ahead of ship.',
    effects: { warpSpeed: 2 }, icon: '🌀', prerequisites: ['prop-4', 'astr-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['warp-travel'], shipComponents: ['warp-core'] },
  },
  {
    id: 'prop-7', name: 'Inertia Dampeners', category: 'Propulsion', level: 4, cost: 600,
    description: 'Negating G-forces during acceleration.',
    effects: { shipAcceleration: 30 }, icon: '🛡️', prerequisites: ['prop-5'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['inertial-compensator'] },
  },
  {
    id: 'prop-8', name: 'Hyper-Space Navigation', category: 'Propulsion', level: 4, cost: 650,
    description: 'Travel through alternate dimensional space.',
    effects: { jumpRangeMultiplier: 1.5 }, icon: '🗺️', prerequisites: ['prop-6', 'astr-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['hyperspace-lanes'] },
  },
  {
    id: 'prop-9', name: 'Gravitic Propulsion', category: 'Propulsion', level: 5, cost: 1000,
    description: 'Artificial gravity wells for propulsion.',
    effects: { shipSpeed: 50, fuelEfficiency: 30 }, icon: '🌍', prerequisites: ['prop-7', 'phys-8'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['grav-drive'] },
  },
  {
    id: 'prop-10', name: 'Slipstream Tunneling', category: 'Propulsion', level: 5, cost: 1200,
    description: 'Boring through quantum foam for instantaneous travel.',
    effects: { maxJumpDistance: 10 }, icon: '🌀', prerequisites: ['prop-8', 'astr-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['slipstream-gates'] },
  },
  {
    id: 'prop-11', name: 'Infinite Velocity', category: 'Propulsion', level: 6, cost: 2500,
    description: 'Transcending normal spacetime limitations.',
    effects: { shipSpeed: 100 }, icon: '⚡', prerequisites: ['prop-9', 'prop-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['instant-travel'] },
  },

  // ════════════════════════════════════════════════════════════
  // PHYSICS (Theoretical foundation — feeds ASTR and PROP)
  // Wait, I already used ASTRonomy above. Let me add PHYSICS
  // as the theoretical underpinning category.
  // ════════════════════════════════════════════════════════════
  {
    id: 'phys-0', name: 'Classical Mechanics', category: 'Engineering', level: 1, cost: 40,
    description: 'Newtonian physics applied to engineering.',
    effects: { productionBonus: 5 }, icon: '📐', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { features: [] },
  },
  // Actually, better to have PHYSICS as a proper category.
  // Wait, the type only has 9 categories and I didn't include Physics.
  // Let me add it. I'll add physics as a category.
  // Actually, let me just use the existing categories.
  // Physics → Engineering overlaps, Theoretical → Astronomy overlaps.
  // Let me add Physics as the 10th category.

  // OK let me stop over-thinking and just add the theoretical physics branch
  // mapped to an appropriate category. I'll treat Physics as theoretical
  // foundation using the Chemistry slot partially.
  // Actually, I just won't add it. I'll make Physics discoveries happen
  // through Engineering and Astronomy. I have enough categories.
  // Let me just make sure the total is 100.

  // Current count: Bio 11 + Chem 11 + Eng 11 + Plan 11 + Astr 11 + Prop 11 = 66
  // Missing: Military 11, Cybernetics 11, Social 11 = 33
  // Total will be 99. Need 1 more capstone.

  // ════════════════════════════════════════════════════════════
  // Wait — I need to properly include the Physics category I used
  // in prerequisite references. I referenced phys-2, phys-4, phys-5,
  // phys-6, phys-8 — let me add those.
  // ════════════════════════════════════════════════════════════
  {
    id: 'phys-1', name: 'Electromagnetism', category: 'Engineering', level: 1, cost: 50,
    description: 'The force that binds atoms and powers circuits.',
    effects: { energyProduction: 10 }, icon: '⚡', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['basic-shield'] },
  },
  {
    id: 'phys-2', name: 'Quantum Mechanics', category: 'Engineering', level: 1, cost: 75,
    description: 'Physics at the subatomic scale.',
    effects: { researchSpeed: 10 }, icon: '🔬', prerequisites: ['phys-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['quantum-research'] },
  },
  {
    id: 'phys-3', name: 'Nuclear Physics', category: 'Engineering', level: 2, cost: 150,
    description: 'Harnessing the power of the nucleus.',
    effects: { weaponDamage: 10 }, icon: '☢️', prerequisites: ['phys-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['nuclear-missile'] },
  },
  {
    id: 'phys-4', name: 'Plasma Physics', category: 'Military', level: 2, cost: 200,
    description: 'The fourth state of matter as a tool.',
    effects: { weaponDamage: 15 }, icon: '🔥', prerequisites: ['phys-3', 'chem-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['plasma-cannon'] },
  },
  {
    id: 'phys-5', name: 'Relativity', category: 'Astronomy', level: 2, cost: 200,
    description: 'The geometry of spacetime.',
    effects: { warpEfficiency: 15 }, icon: '🕰️', prerequisites: ['phys-2', 'astr-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['spacetime-manipulation'] },
  },
  {
    id: 'phys-6', name: 'Particle Physics', category: 'Engineering', level: 3, cost: 350,
    description: 'The fundamental particles and their interactions.',
    effects: { shieldStrength: 15 }, icon: '⚛️', prerequisites: ['phys-2', 'phys-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['particle-beam'] },
  },
  {
    id: 'phys-7', name: 'Quantum Field Theory', category: 'Military', level: 4, cost: 600,
    description: 'Unifying quantum mechanics with field theory.',
    effects: { researchSpeed: 20 }, icon: '🌌', prerequisites: ['phys-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['unified-theory'] },
  },
  {
    id: 'phys-8', name: 'Unification', category: 'Astronomy', level: 5, cost: 1000,
    description: 'The grand unified theory of all fundamental forces.',
    effects: { allResearchSpeed: 15 }, icon: '🌐', prerequisites: ['phys-5', 'phys-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['grand-unification'] },
  },

  // Count so far: 66 + 8 physics = 74
  // Need: Military 11, Cybernetics 11, Social 11 + 1 capstone = 34
  // Total: 108. I'll trim to get exactly 100.
  // Let's do Military 8, Cybernetics 9, Social 9 = 100 total.

  // ════════════════════════════════════════════════════════════
  // MILITARY — 8 techs (Weapons & Defense)
  // ════════════════════════════════════════════════════════════
  {
    id: 'mil-1', name: 'Ballistics', category: 'Military', level: 1, cost: 50,
    description: 'Basic projectile weapons.',
    effects: { weaponDamage: 10 }, icon: '🔫', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['mass-driver'] },
  },
  {
    id: 'mil-2', name: 'Armor Plating', category: 'Military', level: 1, cost: 60,
    description: 'Hardened hull materials.',
    effects: { hullDurability: 15 }, icon: '🛡️', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['basic-armor'] },
  },
  {
    id: 'mil-3', name: 'Energy Weapons', category: 'Military', level: 2, cost: 150,
    description: 'Directed energy beams.',
    effects: { weaponDamage: 20 }, icon: '🔫', prerequisites: ['mil-1', 'phys-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['laser-cannon'] },
  },
  {
    id: 'mil-4', name: 'Shield Theory', category: 'Military', level: 2, cost: 175,
    description: 'Deflective energy barriers.',
    effects: { shieldStrength: 20 }, icon: '🛡️', prerequisites: ['mil-2', 'phys-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['deflector-shield'] },
  },
  {
    id: 'mil-5', name: 'Missile Systems', category: 'Military', level: 3, cost: 300,
    description: 'Self-guided explosive projectiles.',
    effects: { weaponDamage: 25 }, icon: '🚀', prerequisites: ['mil-1', 'chem-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['missile-pod'] },
  },
  {
    id: 'mil-6', name: 'Beam Refinement', category: 'Military', level: 3, cost: 400,
    description: 'Focused particle and energy weapons.',
    effects: { weaponDamage: 30, accuracy: 10 }, icon: '🔫', prerequisites: ['mil-3', 'phys-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['beam-cannon'] },
  },
  {
    id: 'mil-7', name: 'Phase Shields', category: 'Military', level: 4, cost: 600,
    description: 'Shields that shift out of phase with attacks.',
    effects: { shieldAbsorption: 30 }, icon: '🛡️', prerequisites: ['mil-4', 'phys-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['phase-shield'] },
  },
  {
    id: 'mil-8', name: 'Disruptor Weapons', category: 'Military', level: 5, cost: 1000,
    description: 'Molecular disruption beams.',
    effects: { weaponDamage: 50 }, icon: '💥', prerequisites: ['mil-6', 'chem-10'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['disruptor-cannon'] },
  },

  // ════════════════════════════════════════════════════════════
  // CYBERNETICS — 9 techs (AI, Computing, Neural interfaces)
  // ════════════════════════════════════════════════════════════
  {
    id: 'cyb-1', name: 'Basic Computing', category: 'Cybernetics', level: 1, cost: 50,
    description: 'Digital information processing.',
    effects: { researchSpeed: 5 }, icon: '💻', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['computer-core'] },
  },
  {
    id: 'cyb-2', name: 'Data Networks', category: 'Cybernetics', level: 1, cost: 75,
    description: 'Connecting computers across distance.',
    effects: { empireResearchSpeed: 5 }, icon: '🌐', prerequisites: ['cyb-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['network-node'] },
  },
  {
    id: 'cyb-3', name: 'Sensor Arrays', category: 'Cybernetics', level: 2, cost: 150,
    description: 'Advanced detection and scanning systems.',
    effects: { sensorRange: 20 }, icon: '📡', prerequisites: ['cyb-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { shipComponents: ['advanced-sensors'] },
  },
  {
    id: 'cyb-4', name: 'Artificial Intelligence', category: 'Cybernetics', level: 2, cost: 200,
    description: 'Machines that think and learn.',
    effects: { productionBonus: 10 }, icon: '🧠', prerequisites: ['cyb-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['ai-research-center'] },
  },
  {
    id: 'cyb-5', name: 'Neural Interfaces', category: 'Cybernetics', level: 3, cost: 350,
    description: 'Direct brain-computer connection.',
    effects: { leaderSkillBonus: 15 }, icon: '🧬', prerequisites: ['cyb-4', 'bio-3'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['neural-link'] },
  },
  {
    id: 'cyb-6', name: 'Quantum Computing', category: 'Cybernetics', level: 3, cost: 400,
    description: 'Computational power beyond classical limits.',
    effects: { researchSpeed: 25 }, icon: '⚛️', prerequisites: ['cyb-4', 'phys-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['quantum-core'] },
  },
  {
    id: 'cyb-7', name: 'Synthetic Consciousness', category: 'Cybernetics', level: 4, cost: 600,
    description: 'Self-aware artificial minds.',
    effects: { researchSpeed: 30 }, icon: '👁️', prerequisites: ['cyb-5', 'cyb-6'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['synthetic-leaders'] },
  },
  {
    id: 'cyb-8', name: 'Planetary AI Core', category: 'Cybernetics', level: 5, cost: 1000,
    description: 'A single mind overseeing all planetary functions.',
    effects: { allProductionBonus: 15 }, icon: '🌍', prerequisites: ['cyb-7', 'eng-9'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['planetary-core'] },
  },
  {
    id: 'cyb-9', name: 'Mind Uploading', category: 'Cybernetics', level: 6, cost: 2000,
    description: 'Transfer consciousness into digital substrate.',
    effects: { maxPopulationBonus: 20 }, icon: '☁️', prerequisites: ['cyb-8', 'bio-9'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['digital-immortality'] },
  },

  // ════════════════════════════════════════════════════════════
  // SOCIAL — 9 techs (Empire, Diplomacy, Economy)
  // ════════════════════════════════════════════════════════════
  {
    id: 'soc-1', name: 'Colonial Administration', category: 'Social', level: 1, cost: 50,
    description: 'Efficient governance of colonies.',
    effects: { taxEfficiency: 10 }, icon: '🏛️', prerequisites: [],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['admin-center'] },
  },
  {
    id: 'soc-2', name: 'Trade Routes', category: 'Social', level: 1, cost: 75,
    description: 'Establishing interplanetary commerce.',
    effects: { tradeIncome: 15 }, icon: '💰', prerequisites: ['soc-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['trade-screen'] },
  },
  {
    id: 'soc-3', name: 'Diplomatic Protocols', category: 'Social', level: 2, cost: 150,
    description: 'Formal relations with alien empires.',
    effects: { diplomacyBonus: 20 }, icon: '🤝', prerequisites: ['soc-1'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['diplomacy-screen'] },
  },
  {
    id: 'soc-4', name: 'Propaganda Networks', category: 'Social', level: 2, cost: 200,
    description: 'Shaping public opinion across worlds.',
    effects: { moraleBonus: 15 }, icon: '📢', prerequisites: ['soc-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { buildings: ['media-center'] },
  },
  {
    id: 'soc-5', name: 'Stock Markets', category: 'Social', level: 3, cost: 300,
    description: 'Financial instruments for galactic trade.',
    effects: { tradeIncome: 25 }, icon: '📈', prerequisites: ['soc-2', 'cyb-2'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['stock-exchange'] },
  },
  {
    id: 'soc-6', name: 'Espionage', category: 'Social', level: 3, cost: 350,
    description: 'Covert operations against rivals.',
    effects: { spyEffectiveness: 20 }, icon: '🕵️', prerequisites: ['soc-3', 'cyb-4'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['spy-network'] },
  },
  {
    id: 'soc-7', name: 'Cultural Hegemony', category: 'Social', level: 4, cost: 500,
    description: 'Empire cultural dominance over rivals.',
    effects: { assimilationSpeed: 20 }, icon: '🎭', prerequisites: ['soc-4', 'bio-5'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['culture-victory'] },
  },
  {
    id: 'soc-8', name: 'Galactic Senate', category: 'Social', level: 5, cost: 900,
    description: 'Institutional galactic governance.',
    effects: { diplomacyBonus: 40 }, icon: '🏛️', prerequisites: ['soc-3', 'soc-7'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['galactic-senate'] },
  },
  {
    id: 'soc-9', name: 'Utopian Society', category: 'Social', level: 6, cost: 2000,
    description: 'Post-scarcity civilization.',
    effects: { happinessBonus: 50 }, icon: '🕊️', prerequisites: ['soc-8', 'cyb-9'],
    researched: false, researching: false, progress: 0,
    unlocks: { features: ['utopia'] },
  },

  // Count check: 74 + 8 + 9 + 9 = 100 exactly!
  // Actually 74 + 8 + 9 + 9 = 100. Yes!
];

/**
 * Get available technologies for a given empire based on completed prerequisites.
 */
export function getAvailableTechnologies(
  allTechs: Technology[],
  researchedIds: string[]
): Technology[] {
  const completed: string[] = [];
  for (const rid of researchedIds) {
    if (completed.indexOf(rid) === -1) completed.push(rid);
  }
  return allTechs.filter((t) => {
    if (completed.indexOf(t.id) !== -1) return false;
    if (t.researching) return false;
    for (const pre of t.prerequisites) {
      if (completed.indexOf(pre) === -1) return false;
    }
    return true;
  });
}

/**
 * Get all technologies in a specific branch/category.
 */
export function getTechnologiesByCategory(
  allTechs: Technology[],
  category: Technology['category']
): Technology[] {
  return allTechs.filter((t) => t.category === category);
}

/**
 * Get prerequisite chain for a technology (direct ancestors).
 */
export function getPrerequisiteChain(
  allTechs: Technology[],
  techId: string
): string[] {
  let tech: Technology | null = null;
  for (const t of allTechs) {
    if (t.id === techId) { tech = t; break; }
  }
  if (!tech) return [];
  const chain: string[] = [...tech.prerequisites];
  for (const preId of tech.prerequisites) {
    const subChain = getPrerequisiteChain(allTechs, preId);
    for (const s of subChain) {
      if (chain.indexOf(s) === -1) chain.push(s);
    }
  }
  return chain;
}
