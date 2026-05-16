# M³ · Space Craft

Browser-based **4X space strategy**: procedural galaxy, realtime colony economy, **128×128 planetary surfaces** with fog-of-war and scan drones, a **100-tech research tree**, biology labs & **mixology**, and **first-person pilot mode** for your ships (waypoints, boost, asteroid mining).

---

## Screenshots

Captured gameplay lives under [`screenshots/`](screenshots/) (stable filenames for docs & GitHub):

| File | What it shows |
|------|----------------|
| [`galaxy-fleet-build-queue.png`](screenshots/galaxy-fleet-build-queue.png) | **Galaxy** + **Fleet** sidebar on **Build** — Scout queued at your colony; BC invested advances when you press **End Turn**. |
| [`galaxy-pilot-ship-menu.png`](screenshots/galaxy-pilot-ship-menu.png) | Same strategic layer with **Scout** idle — **click the ship** → **▶ Pilot Ship** in the context menu. |
| [`colony-shipyard.png`](screenshots/colony-shipyard.png) | **Colony** (`C`) screen — population sliders, **Planet Surface**, and ship designs you can queue at the colony. |
| [`planet-construction.png`](screenshots/planet-construction.png) | **Planet surface** — terrain grid + **Construction** sidebar (e.g. Research Lab progressing in real time). |
| [`pilot-mode.png`](screenshots/pilot-mode.png) | **Pilot mode** — **local-space flight** with chase cam + HUD (waypoints, boost, asteroid mining near homeworld). |

<p align="center">
  <img src="screenshots/galaxy-fleet-build-queue.png" alt="Galaxy map with Fleet Build tab and queued Scout — use End Turn to finish production" width="49%">
  <img src="screenshots/galaxy-pilot-ship-menu.png" alt="Galaxy map with ship selected and Pilot Ship in context menu" width="49%">
</p>

<p align="center">
  <img src="screenshots/colony-shipyard.png" alt="Colony management screen with ship designs and Planet Surface" width="49%">
  <img src="screenshots/planet-construction.png" alt="Planet surface with construction sidebar and building progress" width="49%">
</p>

<p align="center">
  <img src="screenshots/pilot-mode.png" alt="Pilot mode — local-space chase camera, HUD, and flight near asteroids" width="72%">
</p>

<p align="center"><strong>Ships for piloting:</strong> Queue a design from **Fleet** → **Build** (or build from **Colony** where available). Investment completes across **End Turn** presses — click **End Turn** until the hull appears on the map as <strong>idle</strong>, then <strong>click the ship</strong> → <strong>Pilot Ship</strong>.</p>

---

## What you can do

| Area | Highlights |
|------|--------------|
| **Empire** | Credits & research points accrue in **real time**; end turn still advances classic queues. |
| **Galaxy** | 3D star map, multi-select fleets, colonize worlds, ship context menu. |
| **Colonies** | Spending sliders, buildings, ship construction. |
| **Planet surface** | Terrain grid, **build** with live progress, **creatures**, **biologists**, **scan drones** + gradual fog reveal. |
| **Research** | Nine-branch tech tree UI, RP pool, AI empires research alongside you. |
| **Labs** | Research Lab: specialization, projects, staff, **codex**, entry to **mixology** (hybrids, release/deploy). |
| **Pilot** | Seamless **local-space flight** near your ship; mining, HUD, Esc menu **Exit to Galaxy** persists position. |

Deeper architecture: [`M3_SYSTEMS.md`](M3_SYSTEMS.md) · Pilot design notes: [`PILOT_MODE.md`](PILOT_MODE.md) · Backlog & vision: [`ROADMAP.md`](ROADMAP.md)

---

## Requirements

- **Node.js** 20.x or **22.x** (LTS recommended)
- **npm** 10+ (ships with Node)

---

## Installation

```bash
git clone https://github.com/humbleaf/space-craft.git
cd space-craft
npm install
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server → [http://localhost:3000](http://localhost:3000) |
| `npm run build` | Production build (Next.js) |
| `npm run start` | Run production server (after `build`) |
| `npm run lint` | ESLint |
| `npm test` | Jest + Testing Library |

Optional: `./start-server.sh` if you keep a fixed Node path via nvm (edit the script for your machine).

---

## Play — first ten minutes

### 1. Start a session

1. Open the app (`npm run dev`).
2. **New Game** (default galaxy size / difficulty is fine).
3. You begin in **Galaxy** view with the HUD visible — same layer as **`screenshots/galaxy-pilot-ship-menu.png`** / **`galaxy-fleet-build-queue.png`**.

### 2. Pilot your first ship

You need a **player-owned** ship in **`idle`** status (not en route somewhere). **New builds** only spawn after **End Turn** has run enough times to finish the queued hull from the colony shipyard — keep clicking **End Turn** until that ship appears on the map. *(Starter fleets usually already include ships you can pilot without waiting.)*

1. **Click your ship** near your homeworld — a **context menu** opens.
2. Choose **▶ Pilot Ship**.  
   - *Also works from* **Fleet** (`F` in the HUD rail) → **Ships** → select hull → **▶ Pilot Ship**.  
   - *If the button is grayed out*, the ship is **`moving`**; use **Cancel Mission** in the same menu or wait for arrival.
3. After the scene loads, **left-click** empty space to drop a **waypoint**; the hull flies there automatically.

**Handy controls** (mirrored on the pilot HUD):

- **Click** — set waypoint · **Right-click** — clear waypoint  
- **E / C** — throttle up / down · **W / S** — pitch & climb/dive · **A / D** — yaw & strafe · **Q** — roll  
- **Space** — boost · **Z** — brake  
- **Drag** — orbit camera (until you tap WASD again) · **Scroll** — zoom  
- **M** — start/stop **mining** when an asteroid is targeted  
- **Esc** — pause → **Resume** or **Exit to Galaxy** *(position is saved on exit)*

### 3. Open a planet & explore

1. **Click your home star** (or any system you own a world in).
2. In the **right system panel**, press **Planet Surface** on your colony.  
   - *Alternative:* **Colony** (`C`) → **Planet Surface** on a row.
3. On the surface: **pan** (middle-drag) / **zoom** (wheel or **+/-**).
4. Use **Build** in the HUD to queue structures; watch **progress** on the map.
5. With a **Research Lab** built: open it for **projects**, hire **biologists** / **physicists**, browse the **codex**, and try the **Mix** tab when you have catalogued species and samples — surface + labs match **`screenshots/planet-construction.png`**.

---

## Tech stack

**Next.js 16** (App Router) · **React 19** · **TypeScript** · **Tailwind CSS** · **Zustand** · **Three.js** + **React Three Fiber** (galaxy & pilot scenes)

---

## Contributing

Fork → feature branch → PR: see [`CONTRIBUTING.md`](CONTRIBUTING.md). Contributor & agent expectations: [`AGENTS.md`](AGENTS.md).

---

## Extra promo assets

Older illustrative captures also live under [`docs/screenshots/`](docs/screenshots/) if you want alternate README crops later.
