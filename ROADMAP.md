# M3 — ROADMAP

**The game that sells its own future to its players, and pays its developers the same day a PR ships.**

This document is the long-horizon plan for M3. It is intentionally bigger than `TASKS.md` — `TASKS.md` describes the current sprint (research lab + tech tree); this file describes where the whole product is heading.

---

## 0. The Vision in One Paragraph

M3 is a browser-based 4X strategy game *and* a self-advertising marketplace. Inside the game, every screen exposes future capabilities through small, playable demos and previews. Players who like a preview can fund its full implementation by pledging into a bounty escrow. Developers (the community, or the core team) browse open bounties on a public board, claim one, open a PR against this repo, and the moment that PR is merged, the escrow releases — same day. The game becomes an honest two-sided marketplace: players collectively decide what gets built next with their wallets; developers turn pull requests into income without intermediaries.

Three flywheel loops:

1. **Demo → Desire → Pledge.** A player tries a 60-second preview of, say, "Fleet Combat Tactics." They want the real thing. They pledge.
2. **Bounty → PR → Payout.** A developer sees the bounty, ships the feature, merges, gets paid that day.
3. **Unlock → Engagement → New Demos.** Shipped features land in the game and unlock new previews further down the tech tree, restarting the loop.

---

## 1. Status Snapshot (what's actually in the codebase today)

`TASKS.md` tracks sprint engineering tasks (research lab, tech tree, polish); many phases **1–5** and **Phase 9** are complete in-tree — see **Current Status** there. Below are pieces of the codebase that are **already implemented but not enumerated in `TASKS.md`** — these are credit-worthy and should be considered "done" when planning new work.

### 1.1 Real-time engine plumbing (done)
- Global 1-second heartbeat in `Game.tsx` driving `tickEconomy(dt)` and `tickResearch(dt)`
- Global 100ms heartbeat driving `tickBuildings(dt)` (lab upgrades + active research projects + building progress all tick here)
- `Empire.rpPool` (accumulated spendable RP) split from `Empire.researchPoints` (per-sec rate) — clean separation
- `Empire.credits` ticks per second, not per turn
- AI research behavior implemented in `tickResearch`: AI empires pick random available techs and research them

### 1.2 Creature ecosystem (done, beyond Phase 4 in `TASKS.md`)
- 12+ creature types in `src/lib/creatures.ts` with SVG pixel art, preferred terrain, aggression/strength/defense/speed
- `CreatureLayer.tsx` renders creatures with real-time movement
- `CreatureDialog.tsx` shows creature stats when clicked
- `CreatureTerritory` system per planet
- Biologists physically walk the surface (`BiologistLayer.tsx`) — not abstract

### 1.3 Tech & unlocks plumbing (done)
- `TechTreeView.tsx` with 9-branch filter UI and progress bars
- `isFeatureUnlocked(featureId)`, `isShipDesignAvailable(designId)`, `getAvailableShipDesigns()` — gating actions in store
- `ShipDesignScreen.tsx` already shows locked designs greyed out with tech prerequisites named
- 100-tech tree data in `src/lib/tech-tree.ts`

### 1.4 Quality of life (done)
- Toast notification system (`ToastContainer.tsx`) — Phase 8.2 in `TASKS.md` lists this but it's actually live
- `saveGame()` / `loadGame()` actions in store, plus a "Load Game" button on the main menu (localStorage-backed)
- Multiple scan drones (`scanDrones[]`) + `buyScanDrone` action (100 BC)
- Gradual fog reveal (`fogProgress` separate from boolean `exploredMap`)
- Mixing Lab dialog (`MixingLabDialog.tsx`) for genetic recombination
- Jest test suite covering 8 screens + generator (`src/**/__tests__/*`)

### 1.5 What's still a stub
- `FleetScreen.tsx` — lists ships, no commands, no fleet grouping UI
- `DiplomacyScreen.tsx` — shows relations, no trade/treaty/declare-war actions
- `LeadersScreen.tsx` — shows leader cards, no assign/dismiss flow
- Real combat (galaxy or planet) — entirely absent
- Ship-design *editor* — only blueprints listed, no slot-by-slot designer
- Multiplayer / online persistence — none

These stubs are the natural first candidates for the bounty system below.

---

## 2. The Self-Advertising Game (Phase A)

The single most important new product surface. Every "future" feature has a **demo capsule** and a **preview card**. Capsules are sandboxes; cards are advertising units.

### 2.1 Demo capsule framework
A demo capsule is a self-contained, low-state scene that runs without affecting the player's save.

- [ ] **Create `src/components/demo/DemoSandbox.tsx`** — host component that mounts a capsule, pauses the main game loop, and exits cleanly
- [ ] **Create `src/lib/demo-registry.ts`** — central registry mapping `demoId → { title, summary, durationSec, component, bountyId }`
- [ ] **Add `screen: 'demo'`** to `GameScreen` union in `types.ts`
- [ ] **Add `enterDemo(demoId)` / `exitDemo()`** store actions; on exit, restore previous `screen`
- [ ] **Sandbox state isolation**: capsules get their own ephemeral mini-store (or read-only snapshot of main store) so they cannot mutate empire state
- [ ] **HUD overlay during demos**: persistent banner reading *"Demo Mode — Like this? Fund it →"* with one-click jump to the bounty page

### 2.2 Initial demo capsules (the launch lineup)
Each capsule is ~30–90 seconds of playable content. The point is to make the player *want* the full feature.

- [ ] **`demo-ship-piloting`** — Manual fly a Frigate around a small test system. Arrow keys + boost. Goal: make the player feel "I want this on the real galaxy map."
- [ ] **`demo-ship-upgrade`** — A 3-slot ship design editor with drag-drop modules (weapon, shield, engine). Player tweaks a Frigate, watches stats update, fires it at a dummy target.
- [ ] **`demo-fleet-tactics`** — 3 ships vs. 3 pirates. Click-to-target, formation buttons (line, wedge, scatter). Real combat math is hand-tuned for this demo only.
- [ ] **`demo-planetary-invasion`** — Drop marines onto a hostile colony surface. Tile-by-tile capture.
- [ ] **`demo-diplomacy-negotiation`** — A dialogue tree with an AI ambassador. Bribe / threaten / trade tech. Outcomes show what shipped diplomacy would feel like.
- [ ] **`demo-trade-routes`** — Drag a route between two systems, watch credits flow per sec.
- [ ] **`demo-leader-assignment`** — Drag a leader card onto a planet/ship; show the actual +% multipliers.
- [ ] **`demo-megastructure-builder`** — Place a Dyson swarm / ring world. Cinematic build animation.
- [ ] **`demo-genetic-creature`** — Already partially live; promote to a first-class demo capsule with onboarding text.
- [ ] **`demo-multiplayer-skirmish`** — 1v1 against a stub bot in a fixed map. Plant the seed.

### 2.3 Preview card system
A preview card is a poster — it advertises a feature *without* loading the demo. Cards appear contextually:

- [ ] **Card component `<FeaturePreviewCard demoId={…} />`** with thumbnail, title, 1-line pitch, "Try Demo" + "Fund" buttons, live funding progress bar
- [ ] **"Coming Soon" tiles** scattered across stub screens (FleetScreen, DiplomacyScreen, LeadersScreen) — clicking opens the matching demo
- [ ] **Empty-state replacement** — when the player has zero leaders, the LeadersScreen shows a preview card instead of empty list
- [ ] **Tech-tree adornment** — locked techs that unlock a *demoed* feature get a small "▶ Preview" badge next to them in `TechTreeView`
- [ ] **End-of-turn "What's next?" modal** — randomly suggests an undiscovered demo every 10 turns
- [ ] **`useUnseenDemos()` hook** — tracks which demos the player has and hasn't tried (localStorage)

### 2.4 Demo authoring conventions (for contributors)
- [ ] **Document conventions in `CONTRIBUTING.md`** — demo capsules must: run < 90s, not mutate main store, exit cleanly, work on a 1280×720 viewport, ship a `thumbnail.webp` in `public/demos/`
- [ ] **Lint rule / test** verifying each registered demo has a thumbnail + bounty link

---

## 3. The Bounty Marketplace (Phase B)

A two-sided market: players fund, developers ship.

### 3.1 Data model
- [ ] **Create `src/lib/bounties.ts`** with:
  ```ts
  interface Bounty {
    id: string;                          // 'bounty-fleet-tactics-v1'
    title: string;
    summary: string;                     // shown on cards
    longDescription: string;             // markdown, shown on detail page
    linkedDemoId: string | null;         // demo capsule that previews this feature
    githubIssueUrl: string;              // canonical spec lives in the repo
    status: BountyStatus;
    fundingTargetUsd: number;
    fundingRaisedUsd: number;
    pledges: Pledge[];
    claimedBy: DeveloperRef | null;      // null until a dev claims
    pullRequestUrl: string | null;
    mergedAt: number | null;
    paidOutAt: number | null;
    createdAt: number;
    tags: string[];                      // 'combat', 'ui', 'multiplayer', etc.
    estimatedHours: number | null;
  }

  type BountyStatus =
    | 'proposed'      // ideating, no funding yet
    | 'funding'       // open for pledges
    | 'funded'        // hit target, awaiting dev claim
    | 'in_progress'   // a dev claimed it
    | 'pr_open'       // PR linked, awaiting review
    | 'merged'        // PR merged, payout pending
    | 'paid'          // payout completed
    | 'cancelled';    // refund issued

  interface Pledge {
    id: string;
    bountyId: string;
    userId: string;
    displayName: string;
    avatarUrl: string | null;
    amountUsd: number;
    pledgedAt: number;
    visibility: 'public' | 'anonymous';
    refundedAt: number | null;
  }

  interface DeveloperRef {
    githubLogin: string;
    avatarUrl: string;
    claimedAt: number;
  }
  ```
- [ ] **Add `bounties: Bounty[]`** to top-level `GameState` (or a parallel store — TBD)
- [ ] **Decide on the source of truth**: bounties live in a backend (Postgres) and the game fetches them, *or* they live in repo JSON and a serverless function gates writes. Pick one in §6.

### 3.2 Pledge / escrow flow
- [ ] **Choose escrow mechanism** (see §6 — Open Questions). Initial bias: Stripe Connect with manual KYC for developers; on-chain (USDC on Base) as a v2 option for global devs
- [ ] **`POST /api/pledges`** — authenticated player pledges $X to a bounty
- [ ] **Funds held in platform-owned escrow account** until status flips to `merged`
- [ ] **`POST /api/pledges/:id/refund`** — player can pull back their pledge any time before the bounty is `funded` (and optionally before `in_progress`)
- [ ] **Auto-refund** if bounty is `cancelled` or stays `proposed` past expiry
- [ ] **Stretch goals** — bounties can pass their initial target; the overflow funds polish/bug-bash work tracked on follow-up issues

### 3.3 Developer claim & payout flow
- [ ] **GitHub OAuth** for developers — connect their GH login to a payout account (Stripe Connect onboarding)
- [ ] **`POST /api/bounties/:id/claim`** — one dev can claim a `funded` bounty; transitions to `in_progress`. Optional 7-day exclusivity window, then anyone may submit a PR
- [ ] **PR-bounty linkage** — PR description must contain `Closes #<issueNumber>` or `Bounty: <bountyId>`. A GitHub Action validates and updates the bounty record
- [ ] **CI gate** — bounty cannot transition to `merged` until CI passes (lint, typecheck, jest)
- [ ] **Merge webhook** — on PR merge, status flips to `merged` and a payout job runs:
  - Confirms the PR author matches the claimer (or is otherwise authorized)
  - Releases escrow → dev's connected payout account
  - Status → `paid`
- [ ] **Manual override path** for maintainers (disputes, partial payouts, split bounties)

### 3.4 Bootstrap bounties (the v1 catalog)
These map 1:1 onto the demo capsules in §2.2. Each becomes a live bounty at launch.

| Bounty | Linked Demo | Target | Rough Scope |
|--------|-------------|--------|-------------|
| Real fleet combat | `demo-fleet-tactics` | $1,500 | Tactical combat screen, hit calc, animations |
| Ship design editor | `demo-ship-upgrade` | $1,200 | Slot-based designer, stat preview, tech-gating |
| Ground invasion system | `demo-planetary-invasion` | $1,000 | Tile-by-tile combat, marine units, capture logic |
| Diplomacy dialog trees | `demo-diplomacy-negotiation` | $800 | Treaty types, trade-tech actions, AI responses |
| Trade route economy | `demo-trade-routes` | $700 | Per-second credit flow between systems, route UI |
| Leader assignment + bonuses | `demo-leader-assignment` | $600 | Drag-drop assignment, real bonus application |
| Megastructures | `demo-megastructure-builder` | $2,500 | Dyson swarm, ring world, art + multi-turn build |
| 1v1 skirmish (LAN) | `demo-multiplayer-skirmish` | $3,000 | WebSocket sync, lobby, anti-cheat seed gen |

- [ ] **Seed `data/bounties.json`** with the above (titles, descriptions, target amounts) and link to GitHub issues

---

## 4. Funder Recognition & Utility Screens (Phase C)

Transparency builds trust. Every dollar should be visible.

### 4.1 Bounty Board screen
- [ ] **`src/components/BountyBoardScreen.tsx`** — full-screen, accessible from HUD via new `$` icon
- [ ] Grid of bounty cards, filterable by status / tag / "funded by me"
- [ ] Sort by: hottest (most pledges in last 7 days), nearly funded, newest, biggest
- [ ] Top of screen: aggregate stats — "Total raised: $X • Features shipped: N • Devs paid: M"

### 4.2 Bounty detail page
- [ ] **`<BountyDetail />`** modal/page accessed from a card
- [ ] Sections: video/gif preview (loops the demo capsule), long description (markdown), funding bar, top funders, claim/PR status, GitHub link, comments thread (optional v2)
- [ ] "Try the demo" button (jumps into the linked capsule)
- [ ] "Pledge" button (opens pledge modal with $5/$10/$25/custom)

### 4.3 My Pledges screen
- [ ] **`src/components/MyPledgesScreen.tsx`** — player's contribution history
- [ ] Active pledges (refundable), funded (locked), shipped (with link to feature in-game)
- [ ] Total contributed, features unlocked thanks to you, "thank-you" badges

### 4.4 Funders Hall (the leaderboard)
- [ ] **`src/components/FundersHall.tsx`** — public credits screen, one tile per feature
- [ ] For each shipped feature: top-N funders with avatars, total raised, shipped-on date, "Walk of fame" entry
- [ ] Optional in-game cosmetic: top funders' names embossed on an in-game monument (e.g., a plaque on the player's home planet)

### 4.5 Developer Leaderboard
- [ ] **`src/components/DeveloperLeaderboard.tsx`** — every dev paid, sorted by total earned / features shipped
- [ ] Profile cards link to GitHub
- [ ] Filterable by tag — "Combat specialists," "UI specialists," etc.

### 4.6 Feature Unlock Feed
- [ ] **`<UnlockFeed />`** — chronological stream of merged features, visible from main menu
- [ ] Each entry: feature name, shipped date, dev avatar, funder count, "Try it now" button (deep-links into the relevant screen)

### 4.7 In-game ambient cues
- [ ] **HUD ticker** — small marquee at the bottom of the HUD showing rotating bounty status: *"Fleet Combat is 67% funded — $493 to go"*
- [ ] **Funder badge on planets** — if a funded feature is "Megastructures," the player who funded it sees a tiny credit when they place one
- [ ] **"You helped build this" toasts** on feature first-use — *"You contributed $20 to ship Diplomacy. Thank you."*

---

## 5. Developer Pipeline & PR-Merge Integration (Phase D)

Same-day payouts demand robust automation.

### 5.1 GitHub side
- [ ] **Issue template `bounty.yml`** — every bounty has a canonical issue with structured fields (acceptance criteria, files to touch, demo link)
- [ ] **PR template** — requires `Closes #N` and a brief "what changed" section
- [ ] **Labels**: `bounty:open`, `bounty:claimed`, `bounty:in-review`, `bounty:merged`, `bounty:paid`
- [ ] **CODEOWNERS** for fast-tracked review of bounty PRs
- [ ] **Branch naming convention** `bounty/<id>-<short-slug>`

### 5.2 GitHub Actions
- [ ] **`.github/workflows/bounty-validate.yml`** — on PR open: confirms linked issue exists and bounty is `in_progress` and claimer matches PR author. Posts a status check
- [ ] **`.github/workflows/bounty-payout.yml`** — on PR merge: hits the payout API. Posts a celebratory comment on the merged PR with the payout transaction ID
- [ ] **`.github/workflows/ci.yml`** (extend existing) — must be green before merge is allowed (lint, typecheck, jest, demo capsule smoke test)
- [ ] **Demo capsule smoke test** — a Playwright test that boots each demo capsule and verifies it loads without errors (prevents regression)

### 5.3 Backend services
- [ ] **`apps/api`** (new directory) — minimal Node/Hono or Next.js Route Handlers service with endpoints:
  - `GET /bounties` / `GET /bounties/:id`
  - `POST /pledges` (auth required)
  - `POST /bounties/:id/claim` (GH OAuth required)
  - `POST /webhooks/github` (signed)
  - `POST /webhooks/stripe`
- [ ] **Database** — Postgres + Prisma (or libSQL/Turso for cheaper starting cost)
- [ ] **Background jobs** — Inngest or Trigger.dev for payout retries
- [ ] **Audit log** — every state transition is append-only

### 5.4 Identity & auth
- [ ] **Player auth** — passwordless email magic links (Resend + Auth.js) OR "Sign in with Itch.io / Discord"
- [ ] **Dev auth** — Sign in with GitHub
- [ ] **Linking** — a single account can hold both a player profile and a developer profile

### 5.5 Compliance / legal (cannot be skipped)
- [ ] **Terms of Service** — clear that pledges are non-refundable once bounty is `funded`, payouts are taxable income to devs, platform is escrow not employer
- [ ] **1099 reporting** (US) — Stripe Connect Express handles most of this
- [ ] **EU VAT / UK** — pledges are donations or pre-purchases? Consult counsel
- [ ] **Dispute policy** — what happens if a PR is merged but the feature is broken? Define a 14-day clawback window for catastrophic regressions

---

## 6. Open Questions (must resolve before Phase B ships)

These are blocking decisions, captured here so they don't get lost.

1. **Pledge currency.** USD via Stripe (simple, US-centric, KYC) vs. USDC on Base/Optimism (global, faster, riskier UX). Initial recommendation: **Stripe first, crypto as opt-in v2**.
2. **Bounty data hosting.** Repo JSON (transparent, requires PR to add bounties) vs. database (live, requires admin UI). Recommendation: **DB-backed with a public read-only mirror committed to `data/bounties.json` nightly**.
3. **Multiple claimers per bounty?** First-claim-wins (simple) vs. first-PR-wins (better quality, more wasted dev work). Recommendation: **claim with 7-day exclusivity, then open to all**.
4. **Funding model.** All-or-nothing (Kickstarter style, refund if target not hit) vs. continuous (anyone can ship at any funding level). Recommendation: **all-or-nothing for v1 to keep escrow simple**.
5. **Demos and the public game.** Demos shipped as part of the main bundle (one big binary) vs. lazy-loaded per capsule (smaller initial bundle). Recommendation: **dynamic imports for each capsule, already the pattern used by `Game.tsx` screens**.
6. **Anti-abuse.** What stops a developer from forking, claiming, and merging their own PR via a sock-puppet maintainer account? Recommendation: **multi-maintainer merge required for bounties > $500; full audit log on every payout**.
7. **Open-source license.** The bounty system pays for code written *in this repo*. Repo is currently un-licensed. We need a clear license (MIT/Apache-2.0) before accepting external PRs.

---

## 7. Sequencing & Milestones

### M0 — Foundation (now)
Core planetary realtime builds, research lab + mixology loop, tech tree UI + RP tick, and baseline AI research are playable; remaining gaps are physics polish, directives, and bounty/demo layers (`TASKS.md` snapshot).

### M1 — First Demo Capsule (4 weeks)
Ship the `DemoSandbox`, `demo-ship-piloting`, and the `<FeaturePreviewCard />` component. Plant one card in the FleetScreen stub. Internal-only.

### M2 — Bounty Board Read-Only (6 weeks)
Bounty data model, `BountyBoardScreen`, `BountyDetail`. Bounties pulled from `data/bounties.json` committed to the repo. No pledging yet — just the catalog visible in-game.

### M3 — Pledging Live (10 weeks)
Stripe Connect, pledge flow, escrow, refund. Soft-launch with friends/family on a single bootstrap bounty (e.g., Ship Design Editor).

### M4 — Developer Payout Live (14 weeks)
GitHub Actions, PR-merge → payout pipeline. First external PR paid out same-day. Press moment.

### M5 — Funders Hall + Leaderboards (18 weeks)
Public credits screens, in-game cues, funder badges. Marketing flywheel begins.

### M6 — Full Catalog Live (24 weeks)
All 8 bootstrap bounties open. Aim: 3 of 8 shipped within this milestone.

### M7 — On-chain Pledging (optional, 30+ weeks)
USDC pledging, global dev payouts, decentralized escrow.

---

## 8. Success Metrics

- **Demo conversion**: % of players who try a demo capsule that then pledge to its bounty (target: 5%+)
- **Pledge → ship time**: median days from "funded" to "merged" (target: ≤ 21 days)
- **Ship → payout time**: median minutes from merge to dev payout (target: ≤ 10 minutes)
- **Repeat funders**: % of pledgers who fund a second bounty (target: 30%+)
- **Repeat developers**: % of paid devs who claim a second bounty (target: 50%+)
- **Total marketplace volume** (USD pledged + paid out) — north-star number

---

## 9. Risks

- **Cold-start.** Two-sided marketplaces are notoriously hard to bootstrap. Mitigation: the core team funds and ships the first 3 bounties internally to prove the loop end-to-end before opening to external devs.
- **Quality drift.** External devs may ship sloppy code. Mitigation: strict CI, demo capsule regression suite, maintainer review required, 14-day clawback window.
- **Legal exposure.** Holding escrow money is regulated. Mitigation: Stripe Connect (they own most of the regulatory burden); never touch funds with our own bank account.
- **Demo capsule maintenance cost.** Every shipped feature could deprecate its demo. Mitigation: when a feature ships, its demo becomes the in-game tutorial for that feature — same code, repurposed.
- **Players don't pledge.** Maybe the game is too small. Mitigation: start with friends/family, build first 3 features without external pledges, prove the loop, then market.

---

## 10. Where this lives

- This file: long-horizon plan, updated quarterly
- `TASKS.md`: current sprint checklist + completion snapshot, updated as systems ship
- `M3_SYSTEMS.md`: technical reference for what exists, updated when systems change
- `CONTRIBUTING.md`: fork / branch / PR expectations for contributors
- `AGENTS.md`: coding standards notes for humans and automation (including AI agents)
- GitHub Issues: per-bounty acceptance criteria, updated as work progresses

---

*Document version: 2026-05-15 — roadmap synced with TASKS/M3_SYSTEMS snapshot and CONTRIBUTING.*
