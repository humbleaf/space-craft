# M3 — Space Craft
## Complete System Documentation

---

## 1. Project Overview

M3 (**Space Craft**) is a browser-based 4X space strategy game. Players explore a procedurally generated galaxy, colonize planets, research technologies, design ships, manage colonies, and engage in diplomacy and warfare with AI empires.

**Project root:** repository checkout directory  
**Tech stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Zustand, React Three Fiber, Three.js  
**Build target:** Static export (game screens are client-heavy)

---

## 2. Core Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Next.js 15** | React framework, app router, static export |
| **React 19** | UI rendering |
| **TypeScript** | Type safety (strict mode) |
| **Tailwind CSS** | Utility-first styling |
| **Zustand** | Global game state management |
| **React Three Fiber (R3F)** | 3D galaxy rendering with Three.js |
| **Three.js** | WebGL 3D engine (via R3F + vanilla loaders) |
| **GLTFLoader** | Loading `.glb` spaceship models (vanilla, not drei) |

---

## 3. Game Architecture

```
┌─────────────────────────────────────────┐
│  Game.tsx (Screen Router)               │
│  - Switches between all game screens    │
│  - Always renders HUD overlay           │
├─────────────────────────────────────────┤
│  Screens (mutually exclusive):          │
│  • MainMenu     • GalaxyView            │
│  • ColonyScreen • PlanetView            │
│  • ResearchScreen • ShipDesignScreen    │
│  • FleetScreen • DiplomacyScreen        │
│  • LeadersScreen                        │
├─────────────────────────────────────────┤
│  HUD.tsx (persistent overlay)           │
│  • Top bar (year, credits, RP, planets) │
│  • Navigation tabs (G, C, R, D, F...) │
│  • Right panel (system/planet info)      │
│  • End Turn button                       │
├─────────────────────────────────────────┤
│  State: Zustand Store (store.ts)       │
│  • All game data lives here              │
│  • Actions mutate state immutably        │
└─────────────────────────────────────────┘
```

---

## 4. Core Systems

### 4.1 State Management (`src/lib/store.ts`)

**What it does:**
- Holds the entire game state in a single Zustand store
- Provides actions to mutate state (always immutable updates via `set()`)
- Processes the turn-end cycle (economy, ship movement, construction)

**Key State Slices:**
- `systems[]` — all star systems with planets
- `empires[]` — all empires (player + AI)
- `ships[]` — all ship instances in the galaxy
- `technologies[]` — tech tree
- `shipDesigns[]` — blueprint designs
- `leaders[]` — recruitable leaders
- `buildingTypes[]` — catalog of constructible buildings

**Key Actions:**
| Action | Description |
|--------|-------------|
| `startGame(size, difficulty, aiCount)` | Generates galaxy, creates player empire, sets up home world |
| `nextTurn()` | Processes all planets' economies, moves ships, advances construction queues, spawns completed ships |
| `selectSystem(id)` | Sets selected star, clears selected planet, returns to galaxy view |
| `enterPlanetView(planetId)` | Opens the 128×128 planet surface view |
| `exitPlanetView()` | Returns to galaxy view |
| `setShipDestination(shipId, systemId)` | Sets a ship moving toward a star system (computes ETA from distance/speed) |
| `setShipDestinations(shipIds[], systemId)` | Batch-move multiple ships to one destination |
| `colonizePlanet(shipId, planetId)` | Consumes a Colony ship, gives planet to ship owner, auto-places Colony Base at center |
| `buildShip(planetId, designId)` | Adds a ship design to a planet's build queue |
| `queueBuilding(planetId, typeId, x, y)` | Adds a building to a planet's surface construction queue |
| `cancelBuilding(planetId, queueItemId)` | Removes a queued building, refunding nothing |
| `setPlanetSpending(planetId, eco, ind, res)` | Sets Eco/Industry/Research sliders (auto-normalized to 100%) |
| `previewPlanetSpending(...)` | Returns projected output without mutating state |
| `toggleSelectShip(id, multi)` | Selects/deselects ships (Shift/Cmd for multi-select) |
| `deselectAllShips()` | Clears all ship selections |

**Turn Processing (`nextTurn`):**
1. For each owned planet: runs `processPlanetTurn()` (food, income, research, factory auto-build, population growth)
2. For each planet build queue: invests `production` BC per turn, completes when `bcInvested >= bcTotal`
3. For each ship build queue: same pattern, spawns a new `Ship` instance when complete
4. For each moving ship: advances position by `speed` units toward destination
5. Ships arriving at a system snap to system coordinates and become `status: 'idle'`
6. Increments `turn`

---

### 4.2 Galaxy Generation (`src/lib/generate.ts`)

**What it does:**
- Procedurally generates the entire galaxy on game start
- Uses seeded PRNG (`randS()`) for deterministic replayability
- Creates star systems, planets, terrain, empire assignments, ship designs, technologies

**Seeded PRNG:**
- `setSeed(seed)` — sets the internal seed
- `rand(max)` — integer 0 to max-1
- `randFloat(min, max)` — float in range
- `pickOne(arr)` — random array element
- `shuffle(arr)` — Fisher-Yates shuffle
- Algorithm: `seed = (seed * 16807) % 2147483647` (Park-Miller)

**`generateGalaxy(size, aiCount, seed)` returns:**
- `systems[]` — star systems with planets
- `empires[]` — player + AI empires
- `technologies[]` — full tech tree
- `shipDesigns[]` — default designs (Scout, Colony Ship, Frigate)
- `leaders[]` — pool of recruitable leaders
- `playerId` — the human player's empire ID
- `buildingTypes[]` — catalog of all buildings

**Star System Generation:**
- Picks random (x,y,z) within galaxy bounds
- Assigns 2-5 planets per star
- Names planets with Roman numerals (Alpha I, Alpha II, etc.)
- Star color chosen from warm-to-cool spectrum

**Planet Generation:**
- Type: Toxic, Radiated, Barren, Desert, Tundra, Ocean, Terran, Gaia
- Size: Tiny, Small, Medium, Large, Huge
- Richness: Ultra Poor → Ultra Rich
- `gridCols: 128`, `gridRows: 128` (uniform for all planets)
- `gridMap` — 128×128 terrain array generated via FBM noise

**Terrain Generation (FBM Noise):**
```
noise2D(x, y)      — basic 2D value noise
fbm(x, y, octaves) — fractal Brownian motion summing noise at increasing frequencies

generateTerrainMap(seed):
  1. 5-octave fbm at freq=1/24 → base elevation
  2. 3-octave fbm at freq=1/8  → detail
  3. Threshold: < 0.38 = Water(0), > 0.72 = Mountain(3)
  4. Temperature proxy (detail noise) splits mid-range into Desert(2) vs Grassland(1)
  5. Post-process: removes isolated single-cell water lakes
```

**Terrain Types:**
| Value | Name | Color | Buildable? |
|-------|------|-------|------------|
| 0 | Water | `#1a3a5c` (deep blue) | NO |
| 1 | Grassland | `#2d5a27` (green) | YES |
| 2 | Desert | `#c2a060` (sand) | YES |
| 3 | Mountain | `#5a4a3a` (brown rock) | YES |

**Home World Setup:**
- Always Terran, Small, Abundant
- Population: 4/4
- Factories: 2/4
- Pre-placed Colony Base building at grid center `(63, 63)`
- Pre-placed ships: Scout, Colony Ship

**Default Buildings (`DEFAULT_BUILDING_TYPES`):**
| Building | Size | Cost | Maint | Color | Effect |
|----------|------|------|-------|-------|--------|
| Colony Base | 4 (2×2) | 60 | 0 | `#22c55e` | Starting structure |
| Hydroponic Farm | 1 | 40 | 1 | `#86efac` | +1 food |
| Automated Factory | 4 (2×2) | 80 | 2 | `#94a3b8` | +2 production |
| Research Lab | 4 (2×2) | 100 | 2 | `#a78bfa` | +2 research |
| Marine Barracks | 6 (3×2) | 120 | 2 | `#f87171` | Ground defense |
| Planetary Shield | 9 (3×3) | 200 | 3 | `#60a5fa` | +50 shield |
| Missile Base | 6 (3×2) | 150 | 2 | `#fb923c` | Orbital defense |
| Stock Exchange | 4 (2×2) | 180 | 3 | `#facc15` | +50% income |

**Building Size Dimensions:**
| Size | Width | Height |
|------|-------|--------|
| 1 | 1 | 1 |
| 4 | 2 | 2 |
| 6 | 3 | 2 |
| 8 | 4 | 2 |
| 9 | 3 | 3 |

---

### 4.3 Economy System (`src/lib/economy.ts`)

**What it does:**
- Calculates per-planet food, income, research, and production each turn
- Handles population growth/decline based on food availability
- Auto-builds factories from excess production
- Provides preview calculations without mutating state

**Food System:**
- `foodProduced = pop × (ecoSpending/100) × foodBonus`
- `foodBonus` varies by planet type: Toxic(0.2) → Gaia(2.0)
- Population change depends on `foodPerCapita`:
  - ≥ 1.0: slow growth (+0.1 × foodBonus per turn)
  - ≥ 0.5: stable (no change)
  - ≥ 0.2: slight decline (-0.05)
  - < 0.2: severe famine (-0.15)

**Income (BC):**
- `baseIncome = pop × richMult × 2`
- `factoryIncome = factories × richMult × 0.5`
- Richness multiplier: Ultra Poor(0.5) → Ultra Rich(3.0)

**Research (RP):**
- `research = pop × (resSpending/100) × richMult`

**Production:**
- `production = (pop + factories) × (indSpending/100) × richMult`
- 30% of production auto-builds factories (5 BC each)
- Excess production converts to minor income at 10% rate

**Spending Normalization:**
- Eco + Ind + Res sliders are normalized to sum ≤ 100
- If sum > 100, all three scaled proportionally

---

### 4.4 Planet Surface View (`src/components/PlanetView.tsx`)

**What it does:**
- Renders the 128×128 procedural terrain as a full-screen interactive canvas
- Allows building placement by clicking on valid land tiles
- Shows construction queue with progress bars
- Supports zoom and pan

**Dynamic Cell Sizing:**
- Cell size is computed dynamically based on viewport height
- `cellSize = floor((containerHeight - 32) / 128)`
- Updates on window resize via `ResizeObserver`
- This ensures the 128×128 grid always fills the screen vertically

**Canvas Rendering:**
- Uses HTML5 `<canvas>` with 2D context
- Terrain drawn as solid colored rectangles (one per cell)
- Buildings drawn as semi-transparent colored blocks with borders
- Queued (ghost) buildings drawn with dashed borders at 25% opacity
- Pixelated rendering via `imageRendering: 'pixelated'`

**User Interactions:**
| Input | Action |
|-------|--------|
| Click | Place selected building type at cursor (if valid) |
| Mouse Move | Shows hover tooltip with (x, y) and terrain name |
| Alt+Drag | Pan the map |
| Middle-click+Drag | Pan the map |
| Scroll Wheel | Zoom in/out (0.5× to 5×) |
| +/- buttons | Zoom in/out |

**Placement Validation:**
- Must be owned colony
- Building footprint must be entirely on land (no water tiles)
- Building footprint must not overlap existing buildings
- Must be within 128×128 bounds
- Invalid tiles show red preview box; valid tiles show yellow

|**Right Panel:**
- Lists all 8 building types with cost, size, maintenance
- Click a building to enter placement mode
- Shows "Cancel placement" button when in placement mode
- Displays active construction queue with progress bars
- Each queue item shows: name, BC invested/total, % complete, turns remaining, Cancel button

---

### 4.4b Fog of War & Scan Drone (`src/components/FogOfWar.tsx`, `src/components/ScanDroneLayer.tsx`, `src/lib/scan-drone.ts`)

**What it does:**
- Covers unexplored planet tiles with a dark overlay
- Scan drone autonomously explores land tiles in real time, revealing fog
- Drone behavior mimics creature AI — not turn-based

**Exploration Model:**
- `exploredMap: boolean[][]` on each planet (128×128, default all `false`)
- Optional gradual reveal via `fogProgress` (parallel numeric grid), merged into `exploredMap` over time
- `scanDrone` / `scanDrones[]` track position(s), exploration radius, and activity — player can buy extra drones (`buyScanDrone`)
- `revealAround(exploredMap, fogProgress?, cx, cy, radius)` — reveal within range

**Scan Drone Movement (Real-Time):**
- `ScanDroneLayer` triggers periodic advancement via store (`advanceScanDroneStep`) — multiple drones advance each tick when configured in-store
- Step logic in `scan-drone.ts` prefers visible land neighbors; fog-seeking bias favors unexplored tiles

**Visual Design:**
- Organic breathing blob body (CSS `border-radius` morphing, `scale` animation)
- Inner white core with pulse glow
- Expanding scan ripple ring (3s cycle, fading outward)
- Cyan/teal color scheme (#00e5ff)

**Key Files:**
| File | Role |
|------|------|
| `src/lib/scan-drone.ts` | `getNextScanDroneStepRandom`, `revealAround`, `createScanDrone` |
| `src/components/ScanDroneLayer.tsx` | Real-time tick interval, organic visual rendering |
| `src/components/FogOfWar.tsx` | Dark overlay on unexplored tiles |
| `src/lib/store.ts` | `advanceScanDroneStep()`, `buyScanDrone`, fog helpers |

---

### 4.4c Research Lab, Codex & Mixology

**What it does:**
- Building-type **Research Lab** unlocks planet-local lab state (`researchLab`: level, specialization, projects, upgrades, codex, specimen inventory).
- **Biologists** (`BiologistLayer.tsx`) walk the surface, gather discovery events, field-study creatures, and push `CreatureSample` rows into lab inventory + codex completion (`completeStudy`, `beginCreatureFieldStudy`).
- **Mixology** (`mixology-engine.ts`, `MixingLabDialog.tsx`): pair catalogued species/parent samples → timed mixing jobs → hybrid instances with release/deploy/vault flows; hybrids can appear as roaming map creatures (`CreatureLayer.tsx`).
- Catalog data: native species `creatures.ts`, hybrid definitions `hybrids.ts`; procedural portraits via `codex-portrait.ts` / `hybrid-creature-icon.ts`.

**Key files:**
| Area | Files |
|------|------|
| Types / planet fields | `types.ts` (`researchLab`, `creatures`, `hybrids`, `mixingJobs`, `mixBonuses`, …) |
| Lab logic | `research-lab.ts`, `store-realtime-actions.ts` |
| Mix engine | `mixology-engine.ts`, `hybrids.ts` |
| UI | `ResearchLabDialog.tsx`, `MixingLabDialog.tsx`, `CreatureDialog.tsx` |

Real-time ticks for builds/projects/mix/fog share the **`tickBuildings(dt)`** heartbeat (`Game.tsx`, ~100ms).

---

### 4.5 Galaxy View (`src/components/GalaxyView.tsx`)

**What it does:**
- Renders the 3D galaxy using React Three Fiber
- Displays star systems as glowing spheres
- Renders ships as 3D `.glb` models with emissive materials
- Supports camera controls, ship selection, multi-select, fleet movement

**Star Systems:**
- Stars rendered as `SphereGeometry` with emissive material
- Color varies by star type (warm yellow → cool blue)
- Click to select (opens right-side info panel)
- Invisible click-catcher sphere (`radius 0.6`) ensures clickability at all zoom levels

**Ships:**
- Model: `public/models/Spaceship.glb` (265KB low-poly GLB)
- Loaded via vanilla `GLTFLoader` (not `useGLTF` from drei)
- Module-level cache: parsed once, cloned per ship instance
- Scale: 0.12 (small), Y-offset: +1.0 (hovers above stars)
- Emissive material makes ships self-illuminating (no point lights)
- `emissiveIntensity`: 0.35 (idle/moving), 1.0 (selected)
- `roughness: 0.4`, `metalness: 0.6` preserves 3D detail
- Ships face their destination via `Math.atan2(dx, dz)` rotation
- Invisible click-catcher sphere (`radius 1.2`) for reliable selection

**Camera:**
- `OrbitControls` with damping
- Zooms with mouse wheel
- Pans with right-click drag
- Selected ships/systems can auto-focus camera

**Fleet Selection:**
- Click = select single ship
- Shift/Cmd+Click = toggle multi-select
- Click empty space = deselect all
- Multi-selected ships move together when given a destination

---

### 4.6 Screen Router (`src/components/Game.tsx`)

**What it does:**
- Main game component that conditionally renders the active screen
- Uses dynamic imports with `ssr: false` for all screens
- Prevents server-side rendering of WebGL/canvas components
- Always renders `<HUD />` as an overlay

**Screen Map:**
```
screen === 'main-menu'    → MainMenu
screen === 'galaxy'       → GalaxyView
screen === 'colony'       → ColonyScreen
screen === 'planet-view'  → PlanetView
screen === 'research'     → ResearchScreen
screen === 'ship-design'  → ShipDesignScreen
screen === 'fleet'        → FleetScreen
screen === 'diplomacy'    → DiplomacyScreen
screen === 'leaders'      → LeadersScreen
```

---

### 4.7 HUD (`src/components/HUD.tsx`)

**What it does:**
- Persistent overlay visible on all screens (except main menu)
- Top bar shows empire status and navigation
- Right panel shows details for selected star system

**Top Bar:**
- Logo: "M³ Space Craft"
- Year: `3500 + turn`
- Credits (green), Research Points/turn (cyan), Planet count (purple)
- End Turn button (triggers `nextTurn()`)

**Navigation Tabs:**
- G = Galaxy, C = Colony, R = Research, D = Design
- F = Fleet, X = Diplomacy, L = Leaders
- Current screen highlighted

**Right Panel (System Info):**
- Shows when a star system is selected in galaxy view
- Lists all planets with type/size/richness
- Owned planets show: population, factories, production
- "Planet Surface" button opens PlanetView for owned planets
- Close button collapses panel

---

### 4.8 Colony Screen (`src/components/ColonyScreen.tsx`)

**What it does:**
- Lists all player-owned colonies
- Each colony card shows: name, population, factories, production, income, research
- Spending sliders (Eco/Ind/Res) with live preview
- Expandable cards show detailed stats
- "Planet Surface" button opens the planet view for that colony

---

### 4.9 Fleet System

**Ship Design (`Ship` type):**
- `id`, `designId`, `owner`, `name`, `x, y, z`
- `destination`, `eta` — for movement
- `hp`, `maxHp`, `shields`, `maxShields`
- `experience` (0-100)
- `status`: idle | moving | combat | patrol

**Ship Design Blueprints (`ShipDesign` type):**
- `class`: Frigate → DoomStar
- `role`: Scout, Colony, Combat, Bomber, Transport
- `hullPoints`, `shields`, `beamDefense`, `missileDefense`
- `speed`, `range`
- `weapons[]`: type, count, damage, range
- `specials[]`: string array of special abilities
- `cost`, `maintenance`

**Fleet Panel (`src/components/FleetPanel.tsx`):**
- Shows ships at selected system
- Lists ship name, design, HP, status
- Click to select individual ships

**Movement:**
- Distance calculated in 3D: `sqrt(dx² + dy² + dz²)`
- ETA = `ceil(distance / speed)`
- Ships move incrementally each turn by `speed` units
- Arrival snaps to target system coordinates

---

### 4.10 Research System (`ResearchScreen.tsx`, `TechTreeView.tsx`)

**What it does:**
- Uses **`TechTreeView`** as the interactive overlay for ~100 technologies (`tech-tree.ts`).
- Categories span Biology, Chemistry, Engineering, Planetology, Astronomy, Propulsion, Physics, Military, Cybernetics, Social (see tech metadata).
- Empires accumulate **`rpPool`** spendable RP per second (`tickResearch`) from population + lab modifiers; starting/stopping research deducts RP and advances progress server-authoritative-style on the client loop.
- Tech completion updates empire flags and feeds **`isShipDesignAvailable`** / **`isFeatureUnlocked`** hooks (feature gating still evolving).

---

### 4.11 Diplomacy System (`DiplomacyScreen.tsx`)

**What it does today:**
- Lists known empires and relationship scores — useful context panel.

**Stub:** Trade flows, treaties, declare-war UX, and negotiation loops are **not** implemented (`ROADMAP.md` §1.5).

---

### 4.12 Leaders System (`LeadersScreen.tsx`)

**What it does today:**
- Shows recruitable leader cards and skill summaries.

**Stub:** Assignment to planets/ships and applying bonuses in simulation **not** wired end-to-end (`ROADMAP.md` §1.5).

---

## 5. Data Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  User Input │────→│  Zustand    │────→│  React UI   │
│  (click,    │     │  Store      │     │  (re-render)│
│  drag, key) │←────│  (store.ts) │←────│             │
└─────────────┘     └─────────────┘     └─────────────┘
       │                   │
       ↓                   ↓
┌─────────────┐     ┌─────────────┐
│  R3F Canvas │     │  HTML5      │
│  (Galaxy)   │     │  Canvas     │
│             │     │  (Planet)   │
└─────────────┘     └─────────────┘
```

**State Update Pattern:**
1. User interacts with UI (click button, drag slider, click canvas)
2. Component calls Zustand action (e.g., `queueBuilding()`)
3. Zustand `set()` creates new state object (immutable)
4. All subscribed components re-render with new state
5. Canvas components redraw in `useEffect`

**Turn End Flow:**
1. User clicks "End Turn"
2. `nextTurn()` runs:
   a. `processPlanetTurn()` for every owned planet
   b. Invests BC into ship build queues → spawns completed ships
   c. Invests BC into planet building queues → places completed buildings
   d. Advances moving ships by `speed` toward destinations
   e. Updates empire credits, research points, planet lists
3. State updates trigger UI re-render
4. GalaxyView shows ships in new positions

---

## 6. Component Reference

| Component | File | Purpose |
|-----------|------|---------|
| Game | `Game.tsx` | Screen router, renders current screen + HUD |
| MainMenu | `MainMenu.tsx` | Title screen, new game options |
| GalaxyView | `GalaxyView.tsx` | 3D galaxy with stars, ships, camera controls |
| PlanetView | `PlanetView.tsx` | 128×128 planet surface, building placement |
| TechTreeView | `TechTreeView.tsx` | 100-tech grid, RP spend, branch filters |
| BuildMenuDialog | `BuildMenuDialog.tsx` | Real-time surface construction catalog + placement flow |
| BiologistLayer | `BiologistLayer.tsx` | Biologist paths, fog reveal hooks, study timers |
| CreatureLayer | `CreatureLayer.tsx` | Creatures + click-through to stats |
| FogOfWar | `FogOfWar.tsx` | Exploration overlay |
| ScanDroneLayer | `ScanDroneLayer.tsx` | Scan drone rendering + periodic advancement |
| ResearchLabDialog | `ResearchLabDialog.tsx` | Lab level/spec/projects/staff/codex/mix entry |
| MixingLabDialog | `MixingLabDialog.tsx` | Hybrid mixing jobs + outcomes |
| ColonyScreen | `ColonyScreen.tsx` | Colony management list with spending sliders |
| ResearchScreen | `ResearchScreen.tsx` | Full-screen host for `TechTreeView` |
| ShipDesignScreen | `ShipDesignScreen.tsx` | Ship blueprint designer |
| FleetScreen | `FleetScreen.tsx` | Fleet overview and management |
| DiplomacyScreen | `DiplomacyScreen.tsx` | Empire list & scores (trade/war UI stub) |
| LeadersScreen | `LeadersScreen.tsx` | Leader roster (assignment flow stub) |
| HUD | `HUD.tsx` | Persistent overlay: top bar, nav tabs, side panel |
| FleetPanel | `FleetPanel.tsx` | Ships-at-system list in side panel |
| SolarSystemViewer | `SolarSystemViewer.tsx` | Animated system orbital view |

---

## 7. File Structure

```
/Users/rikaisho/Desktop/m3/m3/
├── src/
│   ├── app/
│   │   ├── page.tsx              # Next.js page (renders <Game />)
│   │   ├── layout.tsx            # Root layout
│   │   └── globals.css           # Global styles + Tailwind
│   ├── components/
│   │   ├── Game.tsx              # Screen router
│   │   ├── MainMenu.tsx          # Title screen
│   │   ├── GalaxyView.tsx        # 3D galaxy (R3F + Three.js)
│   │   ├── PlanetView.tsx        # Planet surface (Canvas 2D)
│   │   ├── ColonyScreen.tsx      # Colony management
│   │   ├── ResearchScreen.tsx    # Tech tree
│   │   ├── ShipDesignScreen.tsx  # Ship designer
│   │   ├── FleetScreen.tsx       # Fleet overview
│   │   ├── DiplomacyScreen.tsx   # Diplomacy
│   │   ├── LeadersScreen.tsx     # Leaders
│   │   ├── BuildMenuDialog.tsx   # Surface building picker + placement
│   │   ├── BiologistLayer.tsx    # Biologist units + paths (planet surface)
│   │   ├── CreatureLayer.tsx     # Fauna rendering + interaction
│   │   ├── FogOfWar.tsx          # Planet fog overlay
│   │   ├── ScanDroneLayer.tsx    # Scan drone visuals + tick wiring
│   │   ├── ResearchLabDialog.tsx # Lab specialization / codex / mix entry
│   │   ├── MixingLabDialog.tsx   # Genetic mixing UI
│   │   ├── TechTreeView.tsx      # 100-tech research UI shell
│   │   ├── HUD.tsx               # Persistent overlay
│   │   ├── FleetPanel.tsx        # Ships-at-system list
│   │   └── SolarSystemViewer.tsx # Orbital animation
│   ├── lib/
│   │   ├── types.ts              # All TypeScript interfaces
│   │   ├── store.ts              # Zustand game state + actions
│   │   ├── research-lab.ts       # Lab upgrades, hire flows, codex helpers
│   │   ├── mixology-engine.ts    # Mixing jobs + outcomes tick
│   │   ├── hybrids.ts            # Hybrid species catalog
│   │   ├── creatures.ts          # Native creatures + spawning helpers
│   │   ├── tech-tree.ts          # Technology definitions + helpers
│   │   ├── scan-drone.ts         # Drone motion + fog reveal helpers
│   └── __tests__/                # Test files
├── public/
│   └── models/
│       └── Spaceship.glb         # Low-poly ship model (265KB)
├── next.config.js                # Next.js config (static export)
├── tailwind.config.ts            # Tailwind configuration
├── tsconfig.json                 # TypeScript config
└── M3_SYSTEMS.md                 # This file
```

---

## 8. Type Reference

### Planet
```typescript
interface Planet {
  id: string;
  name: string;
  starId: string;
  orbit: number;
  type: PlanetType;          // Toxic..Gaia
  size: PlanetSize;          // Tiny..Huge
  richness: PlanetRichness;  // Ultra Poor..Ultra Rich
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
  ecoSpending: number;       // 0-100
  indSpending: number;       // 0-100
  resSpending: number;       // 0-100
  food: number;
  pollution: number;
  growthRate: number;
  buildQueue: BuildQueueItem[];          // Ship build queue
  planetBuildQueue: PlanetBuildQueueItem[]; // Legacy / migration companion in some flows
  buildings: Building[];
  gridCols: number;          // Always 128
  gridRows: number;          // Always 128
  gridMap?: (0|1|2|3)[][];  // Terrain: 0=water, 1=grass, 2=desert, 3=mountain
}
```

Extended fields (see `types.ts` for the source of truth): `buildProgress`, `researchLab`, `creatures`, `creatureTerritories`, `exploredMap`, `fogProgress`, `scanDrone` / `scanDrones`, `hybrids`, `mixingJobs`, `mixBonuses`, etc.

### StarSystem
```typescript
interface StarSystem {
  id: string;
  name: string;
  x: number;          // 3D coordinates in galaxy
  y: number;
  z: number;
  color: string;      // Star color hex
  size: number;       // Star size multiplier
  planets: Planet[];
  wormholeTo: string | null;
  nebulaType: string | null;
  owner: string | null;
}
```

### Ship
```typescript
interface Ship {
  id: string;
  designId: string;
  owner: string;
  name: string;
  x: number;
  y: number;
  z: number;
  destination: string | null;  // Target system ID
  eta: number;                 // Turns remaining
  hp: number;
  maxHp: number;
  shields: number;
  maxShields: number;
  experience: number;          // 0-100
  status: 'idle' | 'moving' | 'combat' | 'patrol';
}
```

### Empire
```typescript
interface Empire {
  id: string;
  name: string;
  race: string;
  color: string;
  credits: number;
  bcPerTurn: number;
  /** RP gained per second (rate display); spendable RP lives in rpPool */
  researchPoints: number;
  rpPool?: number;
  researchingTechId?: string | null;
  researchingProgress?: number;
  planets: string[];      // Planet IDs
  ships: string[];        // Ship IDs
  technologies: string[];
  shipDesigns: string[];
  leaders: string[];
  relations: Record<string, number>;
  personality: RaceTrait;
  government: 'Dictatorship' | 'Democracy' | 'Feudal' | 'Confederation' | 'Unification' | 'GalacticFederation';
  taxRate: number;
  spying: number;
}
```

---

## 9. How to Run

```bash
cd /Users/rikaisho/Desktop/m3/m3

# Install dependencies
npm install

# Development server (hot reload)
npx next dev
# Opens at http://localhost:3000

# Type check (no emit)
npx tsc --noEmit

# Build for production
npm run build
# Outputs to ./out/ (static export)
```

---

## 10. Known Patterns & Conventions

**State Immutability:**
- Always use `set((state) => ({ ...state, field: newValue }))`
- Never mutate arrays/objects directly — spread or map

**TypeScript Strictness:**
- No `--downlevelIteration` — use `Array.from(Set)` for Set iteration
- `as const` assertions for literal unions

**Canvas Performance:**
- Terrain canvas redraws only when `planet` or `cellSize` changes
- `imageRendering: 'pixelated'` for crisp pixel art look
- `ResizeObserver` for dynamic cell sizing instead of polling

**3D Performance:**
- GLB model parsed once at module level, cloned per ship
- Emissive materials instead of point lights (cheaper, no light spill)
- Invisible click-catcher spheres for reliable raycasting on tiny objects

---

*Document version: 2025-05-14*
*Generated from codebase analysis of `/Users/rikaisho/Desktop/m3/m3`*

Here is the current state of the planet terrain engine:
    
    What Was Built
    
    File: /Users/rikaisho/Desktop/m3/m3/src/lib/generate.ts (lines 85-321)
    
    Algorithm Summary
    
    1. Continent count — seed decides 2-5 continents per planet
    2. Geometric base shapes — each continent gets one of: circle, square, diamond, triangle (with random rotation)
    3. Tendrils — 24-40 random boundary rollouts per continent, extending arms outward like peninsulas or isthmuses
    4. Domain warping — very slight (±1.5px) organic deformation to break perfect geometry
    5. Binary land mask — inside the shape + tendril radius = land; everything else = water
    6. Spatial terrain noise — grassland/desert/mountain assigned by independent FBM noise across the whole map (not distance-based), eliminating the old concentric ring pattern
    7. Connected-component cleanup — drops tiny land fragments (<20 cells), absorbs tiny water puddles (<80 cells), keeps top 3 water bodies as oceans/seas
    8. Deterministic — same planet seed always produces the same terrain
    
    Terrain Types
    - 0 = Water (impassable, no buildings)
    - 1 = Grassland
    - 2 = Desert  
    - 3 = Mountain
    
    Status
    - Clean TypeScript compile
    - Planet view reachable via Colony → Expand → Planet Surface
    - Terrain renders on <canvas> in PlanetView.tsx
    
    The shapes should now be visible as the underlying geometry (square-ish landmasses with diagonal edges, diamond/rhomboid outlines, triangular coasts) while the tendrils and warp create organic-looking irregular coastlines around those base forms.