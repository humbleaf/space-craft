# M3 — PILOT MODE Plan

**Goal:** Add a new game mode that lets the player take direct control of a ship in a beautiful, low-poly Three.js scene. From galaxy view, clicking a friendly ship opens a context menu with a **Pilot Ship** button; pressing it unloads the galaxy scene and loads a cinematic local-space scene with ion-trail FX, point-and-click navigation, asteroids, neighboring ships, large planet orbs and orbiting moons.

This plan also doubles as the working spec for the `demo-ship-piloting` capsule listed in `ROADMAP.md` §2.2 — that bounty pays for the polished version of this same feature.

---

## 1. UX Storyboard

1. Player is in **GalaxyView**, sees their ships hovering over star systems.
2. Player clicks a friendly ship. Today: the ship gets selected and the FleetPanel mission section appears. **New:** a small floating context menu also opens *anchored near the ship in screen space* with:
   - `▶ Pilot Ship` (primary action, blue)
   - `Set Destination` (when no destination is set)
   - `Cancel Mission` (when ship is moving)
   - `Inspect` (opens FleetPanel mission section like today)
   - `Close`
3. Player clicks `▶ Pilot Ship`. GalaxyView fades to black over ~300ms.
4. **PilotView** mounts. Camera starts behind and above the ship (third-person chase). Skybox is dense starfield with parallax depth. The local sun is a giant bloomed orb. A nearby planet looms; one of its moons orbits visibly. Asteroid field drifts in the middle distance.
5. Cyan ion trails stream from the ship's engines. Engine glow pulses with throttle. Cockpit HUD appears: throttle bar, speedometer, target reticle, mini-map, distance to target, HP/shields.
6. Player moves the mouse — a soft reticle tracks under the cursor in world space. Click anywhere in the void to set a waypoint; the ship auto-pilots toward it, banking into the turn. Double-click ramps to boost. `Space` is manual boost.
7. Player can click on another ship, an asteroid, or a planet to target it (waypoint or scan). Holding `Shift` switches to free-look without changing heading.
8. `ESC` opens the pilot pause menu: Resume, Exit to Galaxy, Settings.
9. On exit, the ship's new position + heading is persisted back to the galaxy state. Galaxy scene re-mounts at the ship's location.

---

## 2. What Already Exists (don't rebuild)

| Asset | Where | Reuse for |
|-------|-------|-----------|
| `public/models/Spaceship.glb` | 265KB low-poly GLB | Player ship + neighbor ships |
| `loadShipModel()` / `useShipModel()` | `GalaxyView.tsx` | Extract to a shared loader |
| `react-three-fiber` + `three` + `@react-three/drei` | `package.json` | Canvas, OrbitControls, Stars, Trail |
| `@react-three/drei` `<Stars>` | `GalaxyView.tsx:303` | Background starfield (denser config) |
| `Ship` type with `x, y, z, designId, status` | `types.ts:189` | Source of truth for ship state |
| `ShipDesign.speed` | `types.ts:171` | Cap for max velocity |
| `GameScreen` union | `types.ts:388` | Add `'pilot'` variant |
| Global 100ms / 1s heartbeats | `Game.tsx:22–39` | Universe keeps ticking while piloting |
| Real-time philosophy | `tickEconomy`, `tickBuildings`, `tickResearch` | No conceptual mismatch |
| Toast system | `ToastContainer.tsx` | "Approaching planet…" / "Asteroid detected" |

**Notably missing:** `@react-three/postprocessing` (for bloom). We'll add this dependency.

---

## 3. Architecture

### 3.1 Screen routing

- [ ] **Add `'pilot'` to `GameScreen` union** in `src/lib/types.ts`
- [ ] **Add to `Game.tsx` screen router**:
  ```tsx
  const PilotView = dynamic(() => import('@/components/PilotView'), { ssr: false });
  // …
  {screen === 'pilot' && <PilotView />}
  ```
- [ ] **Store actions in `store.ts`**:
  ```ts
  enterPilotMode: (shipId: string) => void; // sets screen='pilot', sets pilotedShipId
  exitPilotMode: () => void;                // sets screen='galaxy', persists ship pos+rot
  ```
- [ ] **Add `pilotedShipId: string | null`** to `GameState`
- [ ] **Keep galaxy state untouched while piloting** — pilot scene reads from store but writes back only on exit (to avoid double-writes per frame)

### 3.2 Ship state extensions (needed for real flight)

Today's `Ship` has only `x, y, z` and a `destination/eta` for turn-based movement. Piloting needs continuous orientation + velocity. Solution: **add optional pilot-only fields** that don't break existing flow.

- [ ] **Extend `Ship` interface** in `types.ts`:
  ```ts
  interface Ship {
    // …existing fields…
    // Optional pilot-mode runtime state
    rotation?: [number, number, number];   // euler (yaw, pitch, roll) for persistence
    velocity?: [number, number, number];   // world-space velocity vector
    throttle?: number;                     // 0–1
  }
  ```
- [ ] **Default to galaxy speed cap** from `ShipDesign.speed` when these are absent
- [ ] **`getMaxSpeed(shipId)`** helper returning `design.speed * SPEED_SCALE` (define `SPEED_SCALE = 5` so pilot feels snappier than galaxy)

### 3.3 Scene graph for `PilotView`

```
<Canvas camera={{ fov: 70, near: 0.1, far: 5000 }}>
  <fog attach="fog" color="#0a0f1f" near={400} far={3000}/>
  <PilotEnvironment />            // skybox, stars (3 layered), distant sun
  <Lighting />                    // sunlight + ambient + rim
  <LocalSystem />                 // planets + moons within X units
  <AsteroidField />               // instancedMesh, ~300 rocks
  <NeighborShips />               // other ships rendered from store
  <PlayerShip />                  // the piloted ship + ion trail + engine glow
  <PilotControls />               // headless: mouse pick, keyboard, camera follow
  <Postprocessing />              // bloom + vignette + chromatic aberration
</Canvas>
<PilotHUD />                      // 2D overlay: throttle, reticle, mini-map, etc.
```

### 3.4 Coordinate system & scale

Galaxy view spans ~60 units total. We can't reuse that scale — planets would be specks. The pilot scene has its own **local-space origin** centered on the ship's galaxy position.

- [ ] **`PILOT_SCALE = 100`** — 1 galaxy unit = 100 pilot units. A 5-unit galaxy gap becomes 500 pilot units.
- [ ] **On `enterPilotMode`**, compute:
  ```ts
  const localOrigin = { x: ship.x, y: ship.y, z: ship.z };
  const playerLocalPos = [0, 0, 0]; // ship is at scene origin
  // All other entities transform: localPos = (worldPos - localOrigin) * PILOT_SCALE
  ```
- [ ] **On `exitPilotMode`**, project back:
  ```ts
  newWorldPos = localOrigin + (playerLocalPos / PILOT_SCALE)
  ```
- [ ] **Far-plane = 5000 units** so the skybox horizon doesn't clip
- [ ] **Sun-as-light**: directional light + a billboarded sphere with bloom positioned ~2000 units away in the direction of the nearest star

### 3.5 What to render in local space

Given the ship's galaxy position, decide what's nearby:

- [ ] **Nearest star system** → render the central star as a huge bloomed orb, planets as large textured spheres orbiting it, moons orbiting each planet. Even if "far," they're visible.
- [ ] **Other ships within range** (e.g., same galaxy system, or within 10 galaxy units) → render as scaled-down ships with their own ion trails (cheaper trail config)
- [ ] **Asteroid field** → procedural, seeded by ship ID + system ID so the same ship at the same place sees the same rocks. Stays at fixed local-space positions; doesn't write back to galaxy state.
- [ ] **Background stars** → drei `<Stars>` x 2–3 instances at different radii/densities for parallax

---

## 4. Subsystems (the meat)

### 4.1 PilotCameraController

- [ ] **Third-person chase**: camera trails the ship at offset `[0, 2, -6]` (above & behind), smoothly easing toward target each frame with `lerp(0.08)`
- [ ] **FOV breathing**: FOV at idle = 70°, ramps to 95° when boost is held (cinematic punch). Lerp the FOV every frame
- [ ] **Roll banking**: camera roll matches ship roll * 0.4 (subtler than the ship's roll for readability)
- [ ] **Shake on boost / collision** (subtle, uses sine + random)
- [ ] **Free-look mode** (Shift held): camera detaches from heading, orbits around ship via mouse delta; releases back to chase on Shift up
- [ ] **Cinematic cam mode** (V key, future): wide-angle external cam circling the ship slowly — for screenshots / cutscenes

### 4.2 PilotControls (input layer)

- [ ] **Pointer raycast each frame**: cast a ray from camera through cursor into a virtual plane in front of the ship (~200 units ahead, perpendicular to heading). The hit point is the **target reticle position** rendered as a glowing crosshair.
- [ ] **Left-click**: confirm the current reticle position as a **waypoint**. Ship auto-pilots toward it.
- [ ] **Left-click on object** (ship/asteroid/planet/moon): set that object as the waypoint, and show its info card in the HUD.
- [ ] **Right-click**: clear waypoint (drift).
- [ ] **`W`/`S`**: manual throttle up/down (override auto-pilot's chosen throttle)
- [ ] **`A`/`D`**: manual yaw left/right
- [ ] **`Q`/`E`**: manual roll
- [ ] **`Space`**: boost (2× max speed for as long as held; consumes "energy" if energy system added)
- [ ] **`Z`**: brake (apply negative thrust along velocity vector)
- [ ] **`Shift`** (held): free-look
- [ ] **`Esc`**: pause menu (which also calls `exitPilotMode`)

### 4.3 Ship physics

Lightweight Newtonian model — not a flight sim, just enough to feel weighty.

- [ ] **State per frame**: `position`, `velocity` (vec3), `quaternion`, `angularVelocity` (vec3), `throttle` (0–1)
- [ ] **Thrust**: `accel = forward * throttle * THRUST_MAX` applied per frame
- [ ] **Cap**: `|velocity| ≤ maxSpeed` (from ShipDesign.speed × PILOT_SCALE × throttle), clamp via `velocity.clampLength`
- [ ] **Damping**: light drag `velocity *= 0.995` per frame so ship drifts to stop when throttle 0. (Tuning knob: 0.99 = slidey, 0.999 = floaty.)
- [ ] **Autopilot toward waypoint**: compute desired heading, slerp current quaternion toward it at angular speed proportional to design's maneuverability. When within X units, decel.
- [ ] **Banking**: while turning, apply roll = clamp(-yawRate * 0.5, -PI/3, PI/3) so ship banks into curves
- [ ] **Collision** (v1): soft sphere check against asteroids — bounce velocity, take small HP damage, screen-shake (defer to bounty)

### 4.4 Visual effects

This is the "beautiful" requirement.

- [ ] **Ion trail (engine wash)** — two options, pick one:
  - **Option A:** drei `<Trail>` attached to two engine empty-objects on the ship model. Simple, GPU-line based. Width 0.15, length 40, color `#00d4ff`, fades to alpha 0.
  - **Option B:** custom GPU particle emitter (1000 particles, additive blend, fades over 1s). Heavier but prettier.
  - **Recommendation:** A first (cheap, looks great with bloom), B as polish bounty.
- [ ] **Engine glow** — small emissive sphere (`#00ffff`, intensity = `throttle * 4`) at each engine nozzle; scale = `0.3 + throttle * 0.4`. Bloom catches this for halo effect.
- [ ] **Boost flame** — when boosting, swap engine glow for a longer cone with animated UV scroll (chevron pattern); double trail length
- [ ] **Shield ripple** — fresnel sphere around ship that flashes when hit (future combat)
- [ ] **Bloom** — `@react-three/postprocessing` `<Bloom>` with `intensity=1.5`, `luminanceThreshold=0.4`. Catches sun + engine + ion trail.
- [ ] **Vignette** — subtle dark edges for cinematic feel (`darkness=0.3`)
- [ ] **Chromatic aberration** — `offset=[0.001, 0.001]` only during boost
- [ ] **Motion blur** — disabled by default (perf cost); toggle in settings
- [ ] **Color grading LUT** — cyan/teal shadows, warm highlights (cool cinematic preset)

### 4.5 LocalSystem (planets + moons)

- [ ] **Identify the "host system"** — the star system whose `(x,y,z)` is closest to the ship's `(x,y,z)`
- [ ] **Render the star** as a 60-unit sphere at the system center (scaled into local space), with strong emissive and a `pointLight` providing scene lighting
- [ ] **Render each planet** as a 6–12 unit sphere positioned along its orbit angle (use existing orbital position math from `GalaxyView.tsx:323`)
- [ ] **Planet surface texture**: reuse the existing `planet.gridMap` (128×128) → bake to a canvas → upload as `THREE.CanvasTexture` mapped onto the planet sphere. Reuses the same terrain colors so the planet looks "right." Cached per-planet.
- [ ] **Atmospheric halo**: inverted-normal sphere with custom fresnel material — `color = atmosphere color`, `opacity = pow(1 - dot(view, normal), 3)`
- [ ] **Moons**: 1–3 per planet (seed-deterministic), each a 1–2 unit grey sphere on a circular orbit, rotating each frame
- [ ] **Rings** (for gas giants): textured ring geometry, slight transparency. Optional v2.
- [ ] **Approach detection**: when `distance(ship, planet) < threshold`, fire a HUD toast "Approaching <PlanetName>" and offer a quick-jump prompt that calls `enterPlanetView(planetId)`. This is the magic moment — the game's existing systems meeting the new one.

### 4.6 AsteroidField

- [ ] **Procedural placement** seeded from `(shipId + nearestSystemId)`
- [ ] **`THREE.InstancedMesh`** with ~300 instances of a low-poly icosahedron geometry
- [ ] **Per-instance**: random scale 0.3–3.0, random rotation, random position within a 600-unit cube offset from the planet–star line
- [ ] **Per-frame**: rotate each instance slowly (use `instanceMatrix` updates batched — only update positions if scene tick > 100ms ago, to keep cost low)
- [ ] **Optional displacement noise** on the icosahedron vertices for irregular look (one shared geometry, no per-instance cost)
- [ ] **Color variation** via per-instance color attribute (greys with subtle iron-tinted highlights)

### 4.7 NeighborShips

- [ ] Read `state.ships` from store, **excluding** the piloted ship
- [ ] Filter to ships within ~10 galaxy units of `localOrigin`
- [ ] Project each into pilot-local space, render with the same GLB model
- [ ] If a neighbor is `status: 'moving'`, render a cheap ion trail behind them
- [ ] **Click to target**: clicking sets waypoint and shows "Target: <ShipName>" in HUD; future bounty unlocks `[H]ail` and `[F]ire` keys

### 4.8 PilotHUD (2D overlay)

DOM overlay on top of the Canvas, similar to current HUD.tsx pattern.

- [ ] **Throttle bar** (left side, vertical) — current throttle filled
- [ ] **Speedometer** (top center) — `velocity.length()` displayed in km/s flavor units
- [ ] **Crosshair / reticle** (center) — small glowing dot; expands when waypoint set
- [ ] **Target info card** (bottom center) — when an object is targeted: name, distance, type
- [ ] **Mini-map** (top right) — top-down 2D projection of nearby entities (ships, planets, asteroids within 1000 units); 200×200 canvas refreshed at 5Hz
- [ ] **HP / Shield bars** (bottom left) — from ship state
- [ ] **Boost indicator** (energy bar, near throttle) — for v2 if energy system added
- [ ] **Compass strip** (top edge) — heading indicator with cardinal markers (system, sun, target)
- [ ] **Exit hint** (top right corner) — "Esc — Exit to Galaxy"

### 4.9 PilotPauseMenu

- [ ] **Esc** toggles a centered modal:
  - Resume
  - Settings (mouse sensitivity, FOV, post-fx toggle, audio)
  - Exit to Galaxy (calls `exitPilotMode`)
- [ ] **Pauses physics & rendering** (don't advance velocity while menu open)
- [ ] Uses existing toast / UI design language

---

## 5. The Click → Context Menu (entry point)

The user explicitly called this out: clicking a ship in galaxy view should open a small menu near the ship.

### 5.1 ShipContextMenu component

- [ ] **`src/components/ShipContextMenu.tsx`** — DOM overlay positioned via `useThree().camera.project()` so it follows the ship in screen space
- [ ] **Mount**: when `selectedShip` is set and is owned by player
- [ ] **Position**: project ship world position → screen pixel coords, offset by 30px to the right
- [ ] **Buttons**:
  ```
  ▶ Pilot Ship      (always shown, primary)
  📍 Set Destination (when status='idle')
  🛑 Cancel Mission  (when status='moving')
  🔍 Inspect         (opens FleetPanel mission section)
  ✕ Close
  ```
- [ ] **Pilot click handler**: `useGameStore.getState().enterPilotMode(ship.id)`
- [ ] **Click-outside or Esc**: close menu, deselect ship
- [ ] **Animation**: fade + slight scale-in on open (Tailwind transition)
- [ ] **Z-index** above Canvas (`z-30`) but below pause menu

### 5.2 Integration

- [ ] **GalaxyView ship click** already calls `toggleSelectShip(ship.id)` (line 354); no change needed, just mount `<ShipContextMenu />` somewhere in `GalaxyView` or `Game.tsx` overlay layer
- [ ] **FleetPanel mirror**: also expose the same `▶ Pilot Ship` button in the mission section for keyboard / accessibility paths

---

## 6. Implementation Phases & Checklist

### Phase 1 — Scaffolding (no graphics yet)
- [ ] Add `'pilot'` to `GameScreen` union in `types.ts`
- [ ] Add `pilotedShipId: string | null` to `GameState`
- [ ] Add `enterPilotMode` / `exitPilotMode` store actions
- [ ] Add optional `rotation`, `velocity`, `throttle` fields to `Ship`
- [ ] Add `PilotView.tsx` with an empty `<Canvas>` + black bg + "Pilot Mode" debug text
- [ ] Wire into `Game.tsx` dynamic import
- [ ] Verify `Esc` exits cleanly back to galaxy

### Phase 2 — Click menu & entry point
- [ ] Build `ShipContextMenu.tsx`
- [ ] Wire it into `GalaxyView` overlay layer
- [ ] Verify clicking own ship opens menu, clicking Pilot enters PilotView
- [ ] Verify enemy / other-empire ships do **not** show Pilot button

### Phase 3 — Basic scene & camera
- [ ] Refactor `loadShipModel` from GalaxyView into shared `src/lib/ship-model.ts`
- [ ] Render player ship at origin in PilotView using shared loader
- [ ] Add `<Stars>` background (denser config: count=5000, factor=6)
- [ ] Add directional light from the host star direction
- [ ] Implement `PilotCameraController` (third-person chase with smoothing)
- [ ] Verify ship + stars render and look "in space"

### Phase 4 — Controls & physics
- [ ] Implement keyboard input handler with key state map
- [ ] Implement mouse raycast for target reticle position
- [ ] Implement ship physics: velocity, throttle, quaternion, drag
- [ ] Implement autopilot: slerp toward waypoint, throttle ramp + decel near target
- [ ] Implement manual override controls (WASD/QE/Space/Z)
- [ ] Implement banking on turns
- [ ] Verify "click to fly there" works end-to-end

### Phase 5 — Visual splendor
- [ ] Add `@react-three/postprocessing` dependency
- [ ] Implement `<Bloom>` + `<Vignette>` + conditional `<ChromaticAberration>` during boost
- [ ] Add ion trail (drei `<Trail>` v1)
- [ ] Add engine glow spheres reactive to throttle
- [ ] Add boost-flame variant
- [ ] Tune materials on `Spaceship.glb` for pilot scene (slightly more metallic + emissive)
- [ ] Add multi-layer parallax stars (3× `<Stars>` at radii 200/800/3000)
- [ ] FOV breathing on boost

### Phase 6 — Environment (planets, asteroids, neighbors)
- [ ] Compute `localOrigin` + nearest star system on enter
- [ ] Render host star as huge bloomed orb + scene `pointLight`
- [ ] Render each planet as large textured sphere with atmosphere halo
- [ ] Bake `planet.gridMap` → `CanvasTexture` for planet surfaces (cached)
- [ ] Render moons orbiting planets
- [ ] Build `AsteroidField` with `InstancedMesh` (300 instances, seeded)
- [ ] Render `NeighborShips` from store, project into local space
- [ ] "Approaching planet" toast + quick-jump to `enterPlanetView` prompt

### Phase 7 — HUD
- [ ] `PilotHUD.tsx` with throttle bar, speedometer, reticle
- [ ] Target info card on click
- [ ] Mini-map canvas (top-right, 5Hz refresh)
- [ ] HP / shield bars
- [ ] Compass strip with sun/target markers
- [ ] Esc exit hint

### Phase 8 — Pause menu & settings
- [ ] `PilotPauseMenu.tsx` modal
- [ ] Settings persisted to localStorage (sensitivity, FOV, post-fx)
- [ ] Resume vs. Exit handling
- [ ] Pause physics while open

### Phase 9 — Polish & integration
- [ ] On exit, write back `position`, `rotation`, `velocity=[0,0,0]` to ship in galaxy state
- [ ] Smooth transition: black-fade overlay on enter and exit
- [ ] Sound design hooks (engine hum, boost whoosh, click) — wire empty audio elements for the future audio bounty
- [ ] Make sure `tickEconomy` / `tickResearch` / `tickBuildings` keep running while piloting
- [ ] Verify save/load round-trips piloted-ship state correctly
- [ ] Jest test: `enterPilotMode` → `exitPilotMode` returns to galaxy without state corruption
- [ ] Smoke test: PilotView mounts without throwing for every ship in the default galaxy

### Phase 10 — Stretch / future bounties
- [ ] Cockpit (first-person) camera mode
- [ ] Combat: lasers, missiles, hit detection on asteroids and ships
- [ ] Docking sequence at planets (cinematic + opens PlanetView)
- [ ] Mining asteroids (resource yield)
- [ ] Multiplayer: see other players' piloted ships
- [ ] Cinematic camera for screenshots
- [ ] Replay system (record session for sharing)

---

## 7. File Plan

```
src/
├── components/
│   ├── PilotView.tsx              # new — main scene component
│   ├── PilotHUD.tsx               # new — 2D overlay
│   ├── PilotPauseMenu.tsx         # new — Esc modal
│   ├── ShipContextMenu.tsx        # new — popup menu near clicked ship
│   └── pilot/                     # new — internal sub-components
│       ├── PilotCameraController.tsx
│       ├── PilotControls.tsx
│       ├── PlayerShip.tsx
│       ├── NeighborShips.tsx
│       ├── LocalSystem.tsx
│       ├── AsteroidField.tsx
│       ├── IonTrail.tsx
│       ├── EngineGlow.tsx
│       └── Postprocessing.tsx
├── lib/
│   ├── ship-model.ts              # new — shared GLB loader extracted from GalaxyView
│   ├── pilot-physics.ts           # new — pure physics functions for testing
│   ├── pilot-scene-builder.ts     # new — galaxy→local-space transforms, system detection
│   └── store.ts                   # MOD — add enterPilotMode/exitPilotMode actions
└── lib/types.ts                   # MOD — add 'pilot' screen, pilotedShipId, ship pilot fields
```

---

## 8. Performance Budget

Target: stable 60fps on a 2020 MacBook Pro, ~30fps on integrated graphics.

| System | Budget | Mitigation if over |
|--------|--------|--------------------|
| Asteroid field | 300 instances | Drop to 150, simpler geometry |
| Neighbor ships | 8 max | Cull distant ships; reuse simpler ShipFallback cone |
| Ion trail | 40 segments × 2 engines | Reduce to 20 segments |
| Planet surface texture | 256×256 baked once | Drop to 128×128 |
| Bloom kernel | medium (9) | Drop to low (5) |
| Post-processing chain | Bloom + Vignette + (optional) CA | Disable CA always |
| Update rate | 60 FPS render, 100ms HUD mini-map | Decouple HUD from frame loop |

Profile with the R3F devtools panel during Phase 9 before declaring done.

---

## 9. Risks & Open Questions

1. **Ship model orientation.** The GLB's "forward" axis may not be `-Z`. Need to inspect and apply a corrective rotation in the loader, or pre-rotate the cloned scene root.
2. **Pause-state ambiguity.** Should the galaxy economy continue ticking while piloting? **Recommendation: yes.** The fantasy is the universe living around you. (Settings toggle for players who want to use pilot mode as a chill sandbox.)
3. **Persisting pilot orientation.** Galaxy view doesn't show ship rotation today. Storing it costs nothing and unlocks visual continuity ("ship is pointing toward last waypoint" on re-entry).
4. **Scale of the host star.** A real-scale sun would dominate everything. We'll fudge it: render the star at ~60 units placed ~2000 units away — large enough to feel awe-inspiring, small enough not to occlude gameplay.
5. **Click ambiguity in galaxy view.** Right now, clicking a ship with other ships selected sets their destinations. The new context menu must not break this. **Recommendation:** menu only opens when clicking *unselected* friendly ship; if ship is already selected and other ships are selected, behavior is unchanged.
6. **Mouse capture / lock.** Should the cursor be locked (FPS-style) or free? **Recommendation: free cursor by default** (point-and-click is the core control); offer pointer-lock as an opt-in for keyboard-flight enthusiasts.
7. **Mobile support.** Out of scope for v1. Touch controls are a separate bounty.
8. **`@react-three/drei` Trail component limitations.** Trail attaches to a single object3D. For two engines, we'll need two Trail instances. Verify drei version supports this (recent versions do).

---

## 10. Definition of Done (v1)

The pilot mode v1 ships when **all** of the following are true:

- [ ] Clicking own ship in GalaxyView shows a context menu with `▶ Pilot Ship`
- [ ] Clicking that button cleanly switches to PilotView with a fade
- [ ] Player can fly the ship by clicking in the world; ship banks into turns
- [ ] Manual keyboard controls (WASD/QE/Space) work
- [ ] Boost works and looks visibly different (longer trail, FOV widens, CA on)
- [ ] At least one planet is visible nearby as a large textured orb with atmosphere
- [ ] At least one moon orbits visibly
- [ ] An asteroid field is visible in middle distance
- [ ] At least one neighbor ship (if any in galaxy state) renders correctly
- [ ] Ion trails visible behind the ship, bloomed
- [ ] HUD shows throttle, speed, reticle, HP, mini-map
- [ ] `Esc` opens pause menu; "Exit to Galaxy" returns cleanly with ship's new position persisted
- [ ] No console errors, no memory leak when entering/exiting pilot mode 10 times in a row
- [ ] Lighthouse / R3F devtools shows ≥45 FPS on baseline laptop GPU
- [ ] One Jest test verifies enter→exit round-trip; one Playwright smoke test verifies PilotView mounts

---

## 11. Connection to the bigger picture

This feature is **simultaneously**:

1. **A real game capability** — players who win the funding bounty get to actually fly their ships, not just queue moves.
2. **The first true demo capsule from `ROADMAP.md` §2.2** — the "Pilot Ship Demo" the marketplace will sell.
3. **A graphics showcase** — proves M3 can do beautiful real-time 3D when the design calls for it, which makes the megastructure and combat bounties more credible.
4. **The foundation for future bounties** — combat, mining, docking, multiplayer skirmish all live in this scene.

Build it once, build it well, and it pays back across every layer of the product.

---

*Plan version: 2026-05-15 — initial draft. Owner: project lead.*
