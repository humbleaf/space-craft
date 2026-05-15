# M3 Research Lab & Real-Time Building System — Task Breakdown

## Overview
Refactor the planetary building system from turn-based (`planetBuildQueue` with `turnsRemaining`) to real-time construction (progress bars that fill over seconds). Implement the **Research Lab** as the first real-time building with deep specialization trees, hireable units, and a genetic mixing engine.

---

## Phase 1 — Core Real-Time Building Framework

### 1.1 Update Data Models
- [ ] **Add `BuildProgress` type** to `types.ts`:
  ```ts
  interface BuildProgress {
    id: string;
    buildingTypeId: string;
    targetX: number;
    targetY: number;
    progress: number;        // 0–100
    rate: number;           // progress per second
    costTotal: number;
    costSpent: number;
    status: 'building' | 'paused' | 'completed';
    startedAt: number;      // timestamp
  }
  ```
- [ ] **Replace `PlanetBuildQueueItem` with `BuildProgress[]`** on `Planet` interface
- [ ] **Update `BuildingType`** to include `buildTimeSeconds` and `prerequisite` fields

### 1.2 Real-Time Build Engine
- [ ] **Create `src/lib/build-engine.ts`**
  - `startBuilding(planet, buildingTypeId, x, y): BuildProgress`
  - `tickBuildProgress(progress, dt): BuildProgress` — pure function
  - `completeBuilding(planet, progress): Planet` — returns planet with building added
  - `cancelBuilding(planet, progressId): Planet` — refunds partial resources
  - `checkPrerequisites(planet, empire, buildingTypeId): boolean`

### 1.3 Zustand Store Updates
- [ ] **Remove turn-based queue processing** from `nextTurn()` in `store.ts`
- [ ] **Add `startBuilding(planetId, buildingTypeId, x, y)` action**
- [ ] **Add `tickBuildings(dt: number)` action** — advances all in-progress builds
- [ ] **Add `cancelBuild(planetId, buildId)` action**
- [ ] **Add `pauseBuild(planetId, buildId)` action**

### 1.4 Build Menu UI
- [ ] **Create `BuildMenuDialog.tsx`** — grid of building cards with:
  - Building icon, name, cost, build time
  - Red overlay if prerequisites not met
  - Red overlay if insufficient resources
  - Hover tooltip with description & effects
- [ ] **Add "Build" button to `PlanetView.tsx`** HUD
- [ ] **Click building card → close dialog → enter placement mode**
- [ ] **Placement mode:**
  - Ghost preview of building size on hover
  - Red tint if position invalid (collision, wrong terrain, out of bounds)
  - Click to confirm, check resources, start build
  - ESC or right-click to cancel placement

### 1.5 Progress Visualization
- [ ] **Update `PlanetView.tsx` terrain canvas** to render build progress:
  - Semi-transparent building color
  - Progress bar overlay (green fill)
  - Animated dashed border while building
- [ ] **Add build completion notification** (toast or floating text)

---

## Phase 2 — Research Lab Building

### 2.1 Research Lab Definition
- [ ] **Add to `generate.ts` building catalog**:
  ```ts
  {
    id: 'research-lab',
    name: 'Research Lab',
    size: 4,  // 2x2
    cost: 200,
    buildTimeSeconds: 30,
    maintenance: 2,
    effects: { researchPoints: 5 },
    description: 'Generates research points and unlocks specialization trees.',
    color: '#a855f7',
    prerequisite: null,
  }
  ```

### 2.2 Galaxy-Level Effect
- [ ] **Add `researchPoints` accumulator** to `Empire` interface
- [ ] **On lab completion**: empire gets +5 RP/turn equivalent (scaled to real-time: +5 RP per game-minute)
- [ ] **Update empire research display** in HUD/ResearchScreen

---

## Phase 3 — Specialization System

### 3.1 Specialization Data Model
- [ ] **Add to `types.ts`**:
  ```ts
  type LabSpecialization = 'biology' | 'physics' | null;
  
  interface ResearchLabData {
    level: number;              // 1–5
    specialization: LabSpecialization;
    upgradeProgress: number;    // 0–100
    upgradeCost: number;
    unlockedTechs: string[];
    activeProjects: ResearchProject[];
  }
  
  interface ResearchProject {
    id: string;
    name: string;
    category: 'biology' | 'physics' | 'general';
    progress: number;
    cost: number;
    effect: string;
    prerequisites: string[];
    requiresSamples: boolean;   // true = needs biologist data
  }
  ```
- [ ] **Add `researchLab?: ResearchLabData` to `Planet` interface**

### 3.2 Specialization UI
- [ ] **Create `ResearchLabDialog.tsx`**:
  - Show current level + upgrade button (disabled if insufficient resources)
  - Two locked specialization cards: Biology 🔬 & Physics ⚛️
  - Once specialized, show relevant research tree
  - Progress bars for ongoing research projects
  - Hire unit buttons (Biologist, Physicist)

### 3.3 Upgrade Mechanics
- [ ] **Implement `upgradeLab(planetId)` action in store**
  - Cost scales: 100 * level BC, 50 * level minerals
  - Takes 60 seconds per upgrade
  - Max level 5
  - Each level unlocks 2 new research slots

---

## Phase 4 — Biology Branch

### 4.1 Biologist Unit
- [ ] **Add `Biologist` to types**:
  ```ts
  interface Biologist {
    id: string;
    name: string;
    level: number;
    xp: number;
    currentPlanetId: string;
    status: 'idle' | 'collecting' | 'sequencing' | 'traveling';
    samples: CreatureSample[];
    discoveredCreatures: string[];  // creature type IDs
    currentTarget: string | null;     // creature ID being studied
  }
  ```
- [ ] **Add `biologists: Biologist[]` to `Planet` interface**

### 4.2 Sample Collection
- [ ] **Implement `sendBiologistToCreature(biologistId, creatureId)`**
  - Biologist walks to creature (uses creature movement system)
  - Collecting takes 10–30 seconds depending on creature rarity
  - Creates `CreatureSample`:
    ```ts
    interface CreatureSample {
      creatureId: string;
      creatureTypeId: string;
      dnaHash: string;        // unique identifier for mixing
      traits: CreatureTrait[];
      quality: number;        // 1–5 stars
      collectedAt: number;
    }
    ```

### 4.3 Creature & Flora Dictionary
- [ ] **Create `src/lib/codex.ts`** — persistent discovery database:
  ```ts
  interface CodexEntry {
    id: string;
    name: string;
    type: 'creature' | 'plant';
    planetTypes: PlanetType[];
    firstDiscoveredOn: string;  // planet ID
    discoveredBy: string;       // biologist ID
    dnaSequence: string;        // for mixing
    traits: { name: string; value: number; description: string }[];
    lore: string;
    imageSeed: number;          // for procedural art
  }
  ```
- [ ] **Create `CodexDialog.tsx`** — encyclopedia UI:
  - Filter by type, planet, traits
  - Search by name
  - View DNA sequence (visualized as colored bars)
  - Mix button → opens Mixing Lab

---

## Phase 5 — Genetic Mixing Engine

### 5.1 Mixing Mechanics
- [ ] **Create `src/lib/genetics.ts`**:
  - `mixCreatures(sampleA, sampleB): CreatureGenome`
  - Trait inheritance rules:
    - Dominant traits: 70% chance to pass
    - Recessive traits: 30% chance to pass
    - Mutation: 10% chance for new random trait
    - Lethal combos: 5% chance of failure
  - `generateGenomeHash(traits): string` — deterministic from traits

### 5.2 Mixing Lab UI
- [ ] **Create `MixingLabDialog.tsx`**:
  - Two slots: drop samples from codex
  - Preview panel showing:
    - Possible outcomes with probability bars
    - Trait preview (green = inherited, yellow = mutated, red = lethal)
    - Estimated stats of resulting creature
  - "Synthesize" button — costs 50 BC + 20 seconds
  - Result animation: spinning DNA helix → creature hatches

### 5.3 Synthesized Creatures
- [ ] **Add `synthesized: boolean` to `Creature` interface**
- [ ] **Synthesized creatures can be:**
  - Released on planet (become part of ecosystem)
  - Kept in containment (no territory, decorative)
  - Used as biological weapons (future feature)

---

## Phase 6 — Physics Branch

### 6.1 Physicist Unit
- [ ] **Add `Physicist` to types** (similar to Biologist)
- [ ] **Physics research projects:**
  | Project | Cost | Time | Effect |
  |---------|------|------|--------|
  | Quantum Computing | 500 | 2 min | +20% research speed empire-wide |
  | Warp Drives | 800 | 3 min | Ship speed +30% |
  | Shield Harmonics | 600 | 2.5 min | Planet shields +50% |
  | Particle Beams | 700 | 3 min | Unlocks new weapon tech |
  | Dark Matter Detection | 1000 | 5 min | Reveals hidden systems on galaxy map |
  | Temporal Mechanics | 1200 | 6 min | Building speed +25% |
  | Antimatter Reactors | 900 | 4 min | Ship energy weapons +40% damage |
  | Graviton Manipulation | 1500 | 8 min | Can terraform any planet type |

### 6.2 Physics Lab Fun Features
- [ ] **Mini-events while researching:**
  - "Anomaly Detected!" — click for bonus progress or risk setback
  - "Eureka Moment!" — rare 5% chance to instantly complete project
  - "Lab Accident" — 3% chance, lose 10% progress but gain random discovery
- [ ] **Particle accelerator visualization** — animated canvas background in Physics Lab dialog
- [ ] **Research race** — if multiple empires researching same tech, first to complete gets bonus

---

## Phase 7 — Research Directives

### 7.1 Directive System
- [ ] **Add `ResearchDirective` type**:
  ```ts
  type DirectiveType = 'investigate_flora' | 'investigate_fauna' | 'develop_tech' | 'sequence_genome' | 'field_study';
  
  interface ResearchDirective {
    id: string;
    type: DirectiveType;
    targetId: string | null;   // creature/planet/tech ID
    priority: number;          // 1–5
    assignedBiologists: string[];
    assignedPhysicists: string[];
    progress: number;
    rewards: string[];
  }
  ```

### 7.2 Directive UI
- [ ] **Add directive panel to ResearchLabDialog**
- [ ] **Create directives:**
  - 🔍 **Investigate Flora** — biologist scans plants (when plants implemented)
  - 🔍 **Investigate Fauna** — biologist studies creatures
  - 🔬 **Develop Technology** — physicist researches selected tech
  - 🧬 **Sequence Genome** — biologist sequences collected samples
  - 🌿 **Field Study** — biologist + creature on field expedition (bonus XP)

### 7.3 Auto-Directives
- [ ] **AI director** — if no player directives set, auto-assign idle researchers to highest-priority available task

---

## Phase 8 — Integration & Polish

### 8.1 Save/Load
- [ ] **Update save format** to include `BuildProgress`, `ResearchLabData`, `Biologist`, `CodexEntry`
- [ ] **Handle mid-build save** — restore progress accurately

### 8.2 Notifications
- [ ] **Toast system** for:
  - Build complete
  - Research complete
  - Biologist discovery
  - Lab upgrade complete
  - Mixing complete

### 8.3 Performance
- [ ] **Throttle `tickBuildings`** to run every 100ms, not every frame
- [ ] **Use `requestAnimationFrame` for progress bar smoothness**

### 8.4 Tutorial / Help
- [ ] **Add contextual tooltips** first time user opens:
  - Build menu
  - Research lab
  - Mixing lab
  - Codex

---

## Current Status
- ✅ Real-time scan drone implemented
- ✅ Fog of war working
- ✅ Creature system functional
- ✅ Real-time building framework (Phase 1 — COMPLETE)
- ✅ Research Lab building (Phase 2 — COMPLETE)
- ✅ Specialization system (Phase 3 — COMPLETE)
- ✅ Biology branch + Biologist (Phase 4 — COMPLETE)
- ✅ Codex + Dictionary (Phase 4 — COMPLETE)
- ✅ Genetic mixing engine (Phase 5 — COMPLETE)
- ✅ Biologist real-time field behavior (Phase 4b — COMPLETE)
- ✅ 100-Technology Research Tree data (Phase 6a — COMPLETE)
- ⬜ Tech Tree UI + Research Screen (Phase 6b)
- ⬜ Research progress + RP system (Phase 6c)
- ⬜ Physics branch research projects (Phase 6d)
- ⬜ Research directives (Phase 7)
- ⬜ Integration & polish (Phase 8)

---

## Phase 9 — 100-Technology Research Tree (NEW)

### Overview
A massive 100-technology research tree spanning 9 interconnected branches. Planetary sciences (Biology/Chemistry/Engineering/Planetology) feed into Space sciences (Astronomy/Propulsion), which unlock Military and Cybernetics, ultimately enabling Social and grand unification capstones.

### Branch Summary
| Branch | Techs | Levels | Icon | Focus |
|--------|-------|--------|------|-------|
| 🔬 Biology | 11 | 1-6 | 🧬 | Life sciences, genetics, creature design |
| ⚗️ Chemistry | 11 | 1-6 | ⚗️ | Materials processing, alloys, exotic matter |
| 🔧 Engineering | 11 | 1-6 | ⚙️ | Construction, power, megastructures |
| 🪨 Planetology | 11 | 1-6 | 🌍 | Geology, terraforming, planetary defense |
| 🔭 Astronomy | 11 | 1-6 | 🔭 | Deep space, megastructures, wormholes |
| 🚀 Propulsion | 11 | 1-6 | 🚀 | Chemical to FTL to infinite velocity |
| ⚡ Physics | 8 | 1-5 | ⚛️ | Theoretical foundation for all branches |
| 🔫 Military | 8 | 1-5 | 🛡️ | Weapons, shields, planetary defense |
| 💻 Cybernetics | 9 | 1-6 | 🧠 | AI, computing, neural interfaces |
| 🤝 Social | 9 | 1-6 | 🏛️ | Diplomacy, trade, governance |
| **TOTAL** | **100** | **1-8** |

### 9.1 Technology System Refactor
- [x] **Expand `TechCategory`** to 9 branches: Biology, Chemistry, Engineering, Astronomy, Cybernetics, Military, Social, Propulsion, Planetology
- [x] **Expand `TechLevel`** to 8 levels
- [x] **Add `icon` field** (emoji) to Technology
- [x] **Add `prerequisites: string[]`** to Technology
- [x] **Add `unlocks` field** (buildings, shipComponents, features) to Technology

### 9.2 Tech Tree Data — `src/lib/tech-tree.ts`
- [x] **Write 100 Technology objects** with:
  - Cross-branch prerequisites create emergent research paths
  - Biology → Chemistry → Engineering → Planetology form planetary foundation
  - Physics feeds into Astronomy + Propulsion for space age
  - Military and Cybernetics become available after basic science
  - Social requires tech + population base
  - Capstone techs: Genesis Project, Molecular Transmutation, Infinite Velocity, Dyson Swarm, Utopian Society
- [x] **Utility functions**: `getAvailableTechnologies`, `getTechnologiesByCategory`, `getPrerequisiteChain`

### 9.3 Tech Tree UI
- [x] **Create `src/components/TechTreeView.tsx`**
  - 9-branch visual layout with grid columns
  - Green glow = researched, Blue border = available, Yellow pulse = researching, Grayscale = locked
  - Click tech → detail panel: name, icon, description, cost, effects, prerequisites, unlocks
  - "Start Research" / "Cancel Research" / "Insufficient RP" buttons on detail panel
  - RP cost and estimated time shown
  - Filter by branch using tab buttons (All Branches + 9 categories)
- [x] **R Research screen** wired via HUD navigation → opens TechTreeView overlay
- [x] **Close button** returns to galaxy view

### 9.4 RP System + Research Progress
- [x] **RP Generation**: tickResearch generates RP per second from population + research labs
- [x] **Empire-level `technologies: string[]`** tracks completed research
- [x] **Store actions implemented**:
  - `startResearch(techId)` — checks prerequisites, deducts RP, sets researching
  - `tickResearch(dt)` — advances progress on all researching techs (10%/sec)
  - `cancelResearch(techId)` — refunds 80% of invested RP
  - Auto-completion when progress hits 100%
- [x] **Tech completion** adds tech ID to empire.technologies, applies effects via store

### 9.5 Tech Unlocks Integration
- [x] **Building unlocks data**: each tech has `unlocks.buildings[]` defined
- [ ] **Ship component unlocks**: ship design components not yet filtered by techs
- [ ] **Feature unlocks**: UI elements not yet conditionally rendered by tech status

### 9.6 AI Research Behavior
- [ ] **AI empires select random available tech** and research it over time
- [ ] **AI prioritizes military tech** if at war, economic tech if peaceful
- [ ] **Research race**: first to complete a tech gets small bonus

---