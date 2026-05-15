# M3 - Masters of Orion II Clone - Task Tracker

## Overview
A 4X space strategy game clone built with Next.js + React Three Fiber + Zustand.
Location: `~/Desktop/m3/m3`

**Current Status:** Skeleton complete. All 8 screens render, galaxy generates, UI navigates. Core game loop is stubbed.

---

## Completed (Sprint 0 - Foundation)
- [x] Project scaffolding (Next.js, TypeScript, Tailwind, Jest)
- [x] Core type definitions (`src/lib/types.ts`)
- [x] Galaxy generation with seeded PRNG (48 stars, 1-5 planets each, 8 races)
- [x] Zustand game store with screen routing and selection state
- [x] 3D Galaxy View (react-three-fiber: stars, planets, grid, nebulae, ownership)
- [x] HUD with top bar resource display, bottom nav, side panels
- [x] All 8 game screens (Galaxy, Colony, Research, Ship Design, Fleet, Diplomacy, Leaders, Main Menu)
- [x] 83 passing tests across 9 test suites

---

## Backlog

### Task 1: Planet Economy Per Turn
**Priority:** CRITICAL - Foundation of the core loop
**Why:** Without economy, nothing else matters. Credits, research, and production enable everything.

**What to implement:**
- `nextTurn()` in store.ts: iterate all player planets, calculate:
  - Income = population * taxRate% * richness modifier + factories * richness modifier
  - Research = population * resSpending% + leader bonuses
  - Production = factories * indSpending% + population * (indSpending%/2) + richness modifier
  - Eco spending = population * ecoSpending% (prevents pollution, required at high pop)
  - Update empire.credits, empire.researchPoints
  - Update planet.production, planet.research
  - Population growth: if food > pop, grow; if food < pop, shrink
  - Factory building: auto-build if production budget allows
- Add eco/ind/res spending sliders to ColonyScreen detail view
- Clamp spending to 0-100, normalize if sum > 100
- Show income change preview somewhere

**Files to touch:**
- `src/lib/store.ts` - `nextTurn()`, `setPlanetSpending()`
- `src/lib/types.ts` - maybe add `food` to Planet, `incomePerTurn` preview to Empire
- `src/components/ColonyScreen.tsx` - add spending controls
- `src/components/HUD.tsx` - add `+XX` delta to credits/RP display

**Tests to add:**
- Economy calculation with different planet types/richness
- Spending slider clamping
- Population growth/shrinkage
- Next turn increments year and updates resources

**Acceptance criteria:**
- End Turn button actually changes resource numbers
- Colony screen shows spending sliders that affect outputs
- Player credits increase (or decrease) meaningfully each turn
- Population grows on good planets, shrinks on bad ones if unfed

---

### Task 2: Ship Building at Colonies
**Priority:** HIGH
**Why:** Need ships to explore, colonize, and fight.

**What to implement:**
- Add `buildQueue` to Planet type (array of `{ designId, turnsRemaining, totalTurns }`)
- Colony detail view: dropdown to select ship design + "Build" button
- Queue display with progress bars
- Each turn: decrement `turnsRemaining` on queued items, spawn Ship when done
- Ship cost = design.cost BC deducted from empire on queue
- Production rate determines ships/turn (e.g. Fighter = 35 BC, planet produces 10 BC/turn -> 4 turns)

**Files to touch:**
- `src/lib/types.ts` - `BuildQueueItem`, add to Planet
- `src/lib/store.ts` - `enqueueShipBuild()`, `processBuildQueues()` in nextTurn
- `src/components/ColonyScreen.tsx` - build queue UI

---

### Task 3: Fleet Movement (Move Orders, ETA)
**Priority:** HIGH
**Why:** Ships need to get somewhere to be useful.

**What to implement:**
- Right-click or button on FleetScreen/GalaxyView to set destination
- Calculate distance and ETA based on ship speed and drive tech
- Moving ships update position each turn (interpolate)
- Arrive: update ship.x/y/z to destination, set status idle
- Show movement lines on galaxy view

---

### Task 4: Colonization
**Priority:** HIGH
**Why:** Core 4X mechanic - expand your empire.

**What to implement:**
- Colony ship arrives at unowned planet -> prompt to colonize
- On colonize: planet.owner = player, population = 1 (or half max if good planet)
- Colony ship consumed
- Add planet to empire.planets

---

### Task 5: Research Queue and Progress
**Priority:** HIGH
**Why:** Currently view-only, not playable.

**What to implement:**
- Click tech on ResearchScreen to set as current research
- Spend empire.researchPoints each turn toward current tech
- When complete: add to empire.technologies, clear current research
- Visual progress bar on researching tech
- Show "researching" indicator

---

### Task 6: Basic AI Turn Processing
**Priority:** MEDIUM
**Why:** Need opponents to exist.

**What to implement:**
- Each AI empire on their turn:
  - Basic economy (same formulas)
  - Build colony ships if they have habitable planets
  - Colonize nearest unclaimed planet
  - Research random tech
- Show AI actions summary log after end turn

---

### Task 7: Colony Spending Sliders (eco/ind/res)
**Priority:** MEDIUM (covered partially in Task 1)
**Why:** Player needs to manage planetary focus.

**What to implement:**
- Detail view for each colony with 3 sliders
- Visual feedback on what each slider produces
- Maybe presets: "Research Focus", "Production Focus", "Balanced"
