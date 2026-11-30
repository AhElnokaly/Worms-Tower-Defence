# IMPLEMENTATION BACKLOG — Burrow Bastion: Worms Tower Defense (`Green Valley` V2)

**Authoritative Companion To:** [`implementation_plan_v2.md`](./implementation_plan_v2.md)  
**Allowed `Current status` Values:** `DONE_VERIFIED` | `DONE_UNVERIFIED` | `PARTIALLY_IMPLEMENTED` | `IN_PROGRESS` | `PLANNED` | `BLOCKED` | `UNKNOWN`  
**Complexity Scale (Relative Scope, Not Hour Estimates):** `XS` (tiny config/doc edit) | `S` (single-module logic) | `M` (2–3 modules + unit tests) | `L` (multi-system/UI integration + E2E) | `XL` (cross-cutting overhaul)

---

## 1. Scope Boundaries & Release Tiering

### 1.1 Technical Prerequisites (Phase 0 — Must Complete Before Gameplay Refactor)
- Verify baseline V1 unit tests (`simulation.test.ts`), `tsc --noEmit`, `vite build`, and `node server.ts` / `tsx server.ts` startup (`T0-01`, `T0-02`).
- Resolve `package.json` `"test"` script vs. unused `vitest` dependency (`T0-03`).
- Initialize or verify Git feature branch inside an environment with `.git` / GitHub sync.

### 1.2 Pre-MVP Required Features (Phases 1–4 — Core Playable Engine)
- `Green Valley` 2D Side-View default boot, `1280×720` Full Battlefield camera, `1.0x–1.6x` zoom + Reset View (`T1-01`–`T1-04`).
- 3-tier `RouteGraph` (6 entries, Upper/Main/Underground, Citadel `x=640`), updated `validateLevelData`, 5-wave schedule + pre-wave portal badges (`T2-01`–`T2-04`).
- 4 MVP towers (`Machine Gun`, `Mortar`, `Rocket Launcher`, `Tesla`) × **3 upgrade levels**, 10 non-grid pads, LOS/underground rules, `4` targeting priorities, `65%/45%` sell refund, `Air Strike` (`40 Scrap + 14.0s CD` `PROPOSED`) (`T3-01`–`T3-04`).
- 8 `DestructibleStructure` entities, intact barrier blocking, `drop_fall` bridge collapse fallback, `70%` deck salvage (`OD-03`), between-wave repairs, `±14px` lane crater clamp, `SAVE_VERSION = 2` (`T4-01`–`T4-04`).

### 1.3 MVP 1.0 Scope (Phases 5–8 — Complete Playable Release Candidate)
- 8-layer parallax Green Valley art, 6-state articulated worm rigs, Lv.1–3 tower art, expanded Web Audio SFX (`T5-01`–`T5-04`).
- Custom SVG icons, Menu/Level Select/Workshop/Settings screens, lean mobile-first landscape HUD (`<= 48px` top bar, `<= 86px` bottom dock, `>= 70%` unobstructed battlefield, `>= 44×44px` hitboxes), tap-pad preview, Lv.1–3 inspector (`T6-01`–`T6-04`).
- Headless 5-wave economy balance verification (`T7-01`–`T7-02`), offline-first 1P + preserved 2P Express/WebRTC V2 command relay (`T7-03`–`T7-04`).
- Full build verification, Playwright E2E (`1280×720` & `844×390`), performance profiling (`<= 16.67ms` desktop / `<= 33.3ms` mobile budget), provenance & final doc audit (`T8-01`–`T8-04`).

### 1.4 Deferred Features (Explicitly Outside MVP 1.0)
- Full portrait-orientation vertical split-screen UI optimization (`OD-15`).
- Server-authoritative `GameSimulation` execution, server economy/cheat validation, and live mid-match `SaveSnapshot` reconnect sync (`OD-08`–`OD-11`).
- Secondary tactical weapons (`Bazooka Shell`, `Cluster Bomb`, `Mole Drill`) active in Wave 1 dock if `OD-14` Option A is approved.
- Removal vs. archival cleanup of legacy `IsometricTerrain.ts` (`OD-13`).

### 1.5 Future Version Scope (V1.1+)
- Server-authoritative multiplayer rooms, reconnect snapshot recovery, and anti-cheat command validation.
- 2D Side-View Worlds 2–5 (`Canyon Gorge`, reworked `Frostfang`, etc.), archived `frost_spire` (`Frost-Spore`), and secondary Workshop/artillery abilities (`Mega Bomb`, `Teleport`, `Tunnel Buster`, `Reinforcements`).
- RPG meta-progression (if selected in `OD-14`) and dedicated portrait phone layout.

---

## 2. Milestones, Critical Path & Implementation Order

| Milestone | Phases | Exit Gate | Critical Path Dependency |
| :--- | :--- | :--- | :--- |
| **M0: Verified Baseline** | Phase 0 (`T0-01..03`) | `tsc --noEmit`, unit tests, `vite build`, and `server.ts` verified | Entry point |
| **M1: Playable Green Valley Side-View** | Phases 1–2 (`T1-01..T2-04`) | Enemies march across 3 routes from 6 entries into Central Citadel (`x=640`) on 10-pad map | `M0` → `T1-01..03` → `T2-01..04` |
| **M2: Combat & Destruction Core** | Phases 3–4 (`T3-01..T4-04`) | 4 towers × 3 levels, LOS/underground rules, 8 destructible structures, safe collapse reroutes, `SAVE_VERSION = 2` | `M1` → `T3-01..04` → `T4-01..04` |
| **M3: Visuals, Audio & Mobile UX** | Phases 5–6 (`T5-01..T6-04`) | 6-state articulated worms, 8-layer valley, `>=70%` clear battlefield, `>=44px` hitboxes, full screen flow | `M2` → `T5-01..03` & `T6-01..04` |
| **M4: Balanced & Verified RC** | Phases 7–8 (`T7-01..T8-04`) | 3 winning strategies verified, 2P relay hash parity, Playwright E2E green, perf & provenance signed off | `M3` → `T7-01..04` → `T8-01..04` |

**Recommended Topological Order:** `T0-01` → (`T0-02`, `T0-03`, `T1-01`) → `T1-02` → `T1-03` → (`T1-04`, `T2-01`) → (`T2-02`, `T2-03`) → `T2-04` → `T3-01` → (`T3-02`, `T3-03`, `T3-04`, `T4-01`) → `T4-02` → `T4-03` → `T4-04` → (`T5-01`, `T5-02`, `T5-03`, `T5-04`, `T6-01`) → (`T6-02`, `T6-03`) → `T6-04` → (`T7-01` → `T7-02`, `T7-03` → `T7-04`) → `T8-01` → `T8-02` → `T8-03` → `T8-04`.

---

## 3. Detailed Task Backlog (All 35 Tasks, 13 Fields Each)

### Phase 0 — Repository Verification & Technical Baseline

#### `T0-01` — Verify Baseline Build, TypeScript Check, and V1 Unit Tests
- **Task ID:** `T0-01`
- **Title:** Verify baseline build, TypeScript check, and V1 unit tests on working branch
- **Description:** Execute `npx --yes tsx --test src/game/rules/simulation.test.ts`, `npm run lint` (`tsc --noEmit`), and `npm run build` (`vite build`) in a clean coding branch to confirm exact baseline behavior before V2 edits.
- **Reason:** Prevents stacking V2 refactors atop hidden build or bundling failures.
- **Relevant source files:** `package.json`, `tsconfig.json`, `vite.config.ts`, `src/game/rules/simulation.test.ts`
- **Expected files (new):** None
- **Dependencies:** None
- **Priority:** `P0`
- **Complexity:** `S`
- **Acceptance criteria:** All 12 V1 unit tests pass, `tsc --noEmit` exits `0`, and `vite build` produces `dist/` cleanly on a dedicated V2 working branch.
- **Required tests:** `npx --yes tsx --test src/game/rules/simulation.test.ts`; `npm run lint`; `npm run build`
- **Potential risks:** No `.git` metadata in current container; `vite build` was skipped during documentation-only pass.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(unit suite 12/12 & `tsc --noEmit` verified on `2026-11-29`; `vite build` `NOT_RUN` in this pass; Git branch `UNKNOWN`)*

#### `T0-02` — Verify Production Server Boot (`node server.ts` vs `tsx`)
- **Task ID:** `T0-02`
- **Title:** Verify Express `server.ts` startup under both `tsx` and `npm start`
- **Description:** Boot `server.ts` using `npm run dev` (`tsx server.ts`) and `npm start` (`node server.ts`) to confirm Node TypeScript execution compatibility and `GET /api/health`.
- **Reason:** `package.json` L8 runs `"start": "node server.ts"`, which fails if the deployment Node runtime lacks TypeScript stripping or dislikes `.ts` imports.
- **Relevant source files:** `package.json`, `server.ts`
- **Expected files (new):** None *(or `dist/server.js` build target if compiled)*
- **Dependencies:** `T0-01`
- **Priority:** `P0`
- **Complexity:** `S`
- **Acceptance criteria:** Production server boots cleanly on port `3000` and responds `200 { ok: true }` on `/api/health`.
- **Required tests:** `node server.ts` smoke boot + HTTP `GET /api/health` check
- **Potential risks:** Production environment using Node `< 22.6` or strict ESM `.ts` extension resolution will throw at runtime.
- **Current status:** `UNKNOWN` *(static check passed; runtime `node server.ts` `NOT_RUN`)*

#### `T0-03` — Standardize `package.json` Test Script & Audit Unused `vitest`
- **Task ID:** `T0-03`
- **Title:** Add `"test"` script in `package.json` and resolve unused `vitest` dependency
- **Description:** Align `package.json` with `TEST_STRATEGY.md` by adding `"test": "tsx --test src/**/*.test.ts"` (or removing unused `vitest` if `node:test` remains standard).
- **Reason:** Resolves the doc-vs-code drift logged in `V2_REVISION_AUDIT.md` Section 1.5.
- **Relevant source files:** `package.json`, `TEST_STRATEGY.md`, `src/game/rules/simulation.test.ts`
- **Expected files (new):** None
- **Dependencies:** `T0-01`
- **Priority:** `P1`
- **Complexity:** `XS`
- **Acceptance criteria:** `npm test` executes all `.test.ts` suites reliably with zero extra setup.
- **Required tests:** `npm test`
- **Potential risks:** CI or developer scripts expecting `vitest` vs. `node:test` syntax mismatch.
- **Current status:** `PLANNED`

---

### Phase 1 — Core Architecture & `Green Valley` 2D Side-View Prototype

#### `T1-01` — Define V2 `BuildPadDef`, `ElevationTier`, and `Green Valley` Geometry Contracts
- **Task ID:** `T1-01`
- **Title:** Add `BuildPadDef`, `ElevationTier`, and `green_valley` coordinate contracts
- **Description:** Extend `src/game/types.ts` with `ElevationTier`, `BuildPadDef`, `DestructibleStructureDef`, and `RouteGraph` interfaces, and author `greenValleyMap.ts` containing the 6 entries, Central Citadel (`x=640`), 8 structures, and 10 pad definitions.
- **Reason:** Establishes a single typed source of truth before modifying terrain or simulation logic.
- **Relevant source files:** `src/game/types.ts`, `src/game/data/levels.ts`
- **Expected files (new):** `src/game/data/greenValleyMap.ts`
- **Dependencies:** `T0-01`
- **Priority:** `P0`
- **Complexity:** `S`
- **Acceptance criteria:** All 10 pads (`pad_ul_1`..`pad_ug_2`), 6 entries, and 8 structures match `implementation_plan_v2.md` Sections 6, 9, and 11 and compile strictly under `tsc --noEmit`.
- **Required tests:** `npm run lint` (`tsc --noEmit`)
- **Potential risks:** Coordinate overlap between pads, Citadel gate (`x=592..688`), and drop ramps if altered later.
- **Current status:** `PLANNED`

#### `T1-02` — Implement `SideTerrain.generateGreenValleyProfile()` & Underground Cutaway Mask
- **Task ID:** `T1-02`
- **Title:** Generate `Green Valley` 3-tier terrain profile and subterranean cavern band in `SideTerrain`
- **Description:** Extend `SideTerrain` (`160×90` `Uint8Array`, `8px` grid) with `generateGreenValleyProfile()` carving Left/Right Upper Ridges, chasms, Valley Floor (`y=412..422`), Central Citadel plinth (`x=640`), and continuous Underground Cutaway tunnel (`y=515..612`) with ascending shafts (`x=555`, `x=725`).
- **Reason:** Current `SideTerrain` only builds `canyon_cross_section` with Citadel at the far right edge (`SideTerrain.ts` L44–84).
- **Relevant source files:** `src/game/terrain/SideTerrain.ts`, `src/game/data/greenValleyMap.ts`
- **Expected files (new):** None
- **Dependencies:** `T1-01`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** All 3 elevation tiers and subterranean corridors map accurately to air/solid cells and round-trip identically via RLE serialization without Phaser imports.
- **Required tests:** Unit test verifying solid/air sampling at pad/tunnel coordinates + RLE round-trip
- **Potential risks:** Unintended solid cells blocking MG line-of-sight along flat ground or cavern ceilings.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(RLE & `16×16` dirty-chunk grid `EXISTING`; Green Valley profile `PLANNED`)*

#### `T1-03` — Boot `Green Valley` 2D Side-View as Default & Enforce Non-Grid Pad Placement
- **Task ID:** `T1-03`
- **Title:** Switch default level to `green_valley` side view and enforce pad-only tower placement
- **Description:** Update `GameSimulation` (`simulation.ts` L104) and `App.tsx` (L50) to default to `green_valley` (`cameraMode: 'side'`), refactor `canBuildTowerAt()` to snap/validate against `BuildPadDef` slots instead of arbitrary X positions, and handle legacy isometric retirement per `OD-13`.
- **Reason:** Locked V2 design prohibits isometric primary play and exposed grid placement.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/data/levels.ts`, `src/App.tsx`
- **Expected files (new):** None
- **Dependencies:** `T1-02`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Launching app enters `Green Valley` 2D Side View directly; placing a tower succeeds only on valid unoccupied `BuildPadDef` anchors and rejects non-pad coordinates.
- **Required tests:** Unit tests for default `green_valley` boot and valid/occupied/invalid pad placement
- **Potential risks:** Breaking existing V1 unit tests (`simulation.test.ts` #2, #3, #8) that explicitly test `sunken_terraces` unless tests are updated or `OD-13` keeps iso archived.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(side-view simulation mode exists; defaults to iso & free X placement)*

#### `T1-04` — Render Full-Battlefield `Green Valley` Placeholder, Citadel, Pads & Accessibility Zoom
- **Task ID:** `T1-04`
- **Title:** Render `Green Valley` 1280×720 side-view layout, 10 pad markers, and `1.0x–1.6x` zoom + Reset
- **Description:** Update `BattleScene.ts` to render the `Green Valley` `SideTerrain` cutaway, Central Citadel placeholder (`x=640`), 10 interactive pad highlights, debug route splines, and clamped `1.0x–1.6x` pinch/button zoom with one-tap Reset View.
- **Reason:** Validates Full Battlefield readability and accessibility zoom early before Stage 2 art.
- **Relevant source files:** `src/game/phaser/BattleScene.ts`, `src/game/phaser/createPhaserGame.ts`
- **Expected files (new):** None
- **Dependencies:** `T1-03`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Full `1280×720` battlefield fits at `1.0x` with zero mandatory scrolling; zooming up to `1.6x` clamps within world bounds and Reset View snaps cleanly back to `1.0x`.
- **Required tests:** Browser visual verification at `1280×720` and `844×390`
- **Potential risks:** Camera pan drifting past `1280×720` bounds during pinch gestures on mobile browsers.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(`Phaser.Scale.FIT` `1280×720` & chunk redraw exist; zoom/reset & Green Valley layout missing)*

---

### Phase 2 — Multi-Route Graph & `RouteIntegrityResolver`

#### `T2-01` — Implement `RouteGraph` Data Model & `Green Valley` 3-Route Topology
- **Task ID:** `T2-01`
- **Title:** Build pure-TS `RouteGraph` engine and 6-entry `Green Valley` graph
- **Description:** Create `src/game/rules/routeGraph.ts` defining `RouteNode`, `RouteEdge`, path-query helpers (`getRemainingDistance`, `resolveNextEdge`), and wire the 6 `Green Valley` entries across `Upper Ridge`, `Main Ground`, and `Underground` into Citadel destinations.
- **Reason:** Replaces fragile 1-lane `e.x += dx` side-view walking (`simulation.ts` L1381) with crater-immune multi-route navigation.
- **Relevant source files:** `src/game/types.ts`, `src/game/data/greenValleyMap.ts`
- **Expected files (new):** `src/game/rules/routeGraph.ts`
- **Dependencies:** `T1-01`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Every one of the 6 entries resolves a deterministic route to a Citadel destination and declares fallback edges for conditional bridges/barricades.
- **Required tests:** New `route_graph.test.ts` verifying path resolution from all 6 entries and fallback invariants
- **Potential risks:** Mismatched node coordinates causing sudden visual snaps when enemies transition between edges.
- **Current status:** `PLANNED`

#### `T2-02` — Integrate Deterministic `RouteGraph` Movement into `GameSimulation.stepEnemies()`
- **Task ID:** `T2-02`
- **Title:** Replace linear side-view march with `RouteGraph` edge traversal & clamped surface tracking
- **Description:** Update `stepEnemies()` in `simulation.ts` so side-view enemies advance deterministically along `RouteEdge` polylines, sampling `SideTerrain.getSurfaceY()` strictly clamped within `[edgeY - 10, edgeY + 14]` (`OD-07`) on surface tiers and climbing ascending shafts to the Citadel.
- **Reason:** Enables simultaneous Upper Ridge drops, valley charges, and subterranean shaft climbs without crater soft-locks.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/rules/routeGraph.ts`, `src/game/terrain/SideTerrain.ts`
- **Expected files (new):** None
- **Dependencies:** `T2-01`
- **Priority:** `P0`
- **Complexity:** `L`
- **Acceptance criteria:** Enemies move monotonically along all 3 tiers, never stall in cosmetic craters, and deal `citadelDamage` upon reaching `destination` nodes.
- **Required tests:** `route_graph.test.ts` verifying edge progression, crater clamping, and Citadel arrival across all 6 entries
- **Potential risks:** Float rounding errors on sharp ramp corners causing slight distance drift or re-triggering Citadel hits.
- **Current status:** `PLANNED`

#### `T2-03` — Upgrade `levelValidator.ts` for Multi-Route & Fallback Reachability Checks
- **Task ID:** `T2-03`
- **Title:** Extend `validateLevelData()` to enforce `RouteGraph` connectivity & pad integrity
- **Description:** Upgrade `src/game/rules/levelValidator.ts` to validate all 6 entries reach a `destination` both normally and with all conditional structures collapsed, verify no cyclic fallback loops exist, and verify >=4 valid `BuildPadDef` entries.
- **Reason:** Current validator (`levelValidator.ts` L41–86) only validates iso grids and `sideSpawnX < sideCitadelX`.
- **Relevant source files:** `src/game/rules/levelValidator.ts`, `src/game/rules/routeGraph.ts`
- **Expected files (new):** None
- **Dependencies:** `T2-01`
- **Priority:** `P0`
- **Complexity:** `S`
- **Acceptance criteria:** Valid `green_valley` passes; intentionally disconnected entry, missing fallback, or cyclic graph throws descriptive validation errors.
- **Required tests:** Unit tests covering valid map pass + broken graph/cycle rejection
- **Potential risks:** Overly strict validation accidentally rejecting valid alternate routes with shared `merge` nodes.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(V1 iso + linear side validator exists; V2 graph checks `PLANNED`)*

#### `T2-04` — Author 5-Wave `Green Valley` Schedule & Pre-Wave Entry Portal Threat Badges
- **Task ID:** `T2-04`
- **Title:** Implement 5-wave `green_valley` wave schedule and pre-wave portal preview badges
- **Description:** Populate the 5 `Green Valley` waves (`Valley Scouts` → `Titan Siege`) with per-group `entryId` assignments in `levels.ts`, emit `nextWavePreview` in `HudSnapshot`, and draw glowing portal count/route badges at active entry points during `Prep`.
- **Reason:** Locked V2 loop requires 5 waves ending in Boss and clear pre-wave threat scouting.
- **Relevant source files:** `src/game/data/levels.ts`, `src/game/rules/simulation.ts`, `src/game/phaser/BattleScene.ts`
- **Expected files (new):** None
- **Dependencies:** `T2-02`, `T2-03`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Wave spawns match Section 16 table exactly; `nextWavePreview` accurately lists enemy counts per active entry badge before Wave launch.
- **Required tests:** Unit test checking spawn counts, delays, and portal assignment per wave
- **Potential risks:** Portal badges near screen edges (`x=36` or `x=1244`) clipping under top/bottom HUD if not inset safely.
- **Current status:** `PLANNED`

---

### Phase 3 — 4 MVP Towers (`Lv.1–Lv.3`), `Rocket Launcher`, LOS & Economy

#### `T3-01` — Refactor Tower & Enemy Catalogs for 4×3 Towers, `Rocket Launcher`, and 5 Worm Classes
- **Task ID:** `T3-01`
- **Title:** Refactor `towers.ts` to Lv.1–3, add `rocket_launcher`, archive `frost_spire`, and add 5 V2 worm archetypes
- **Description:** Update `TowerDef` to a 3-element `levels` array (`Lv.1 → Lv.2 → Lv.3`), add `rocket_launcher`, move `frost_spire` into a non-MVP archive list, and define `basic_worm`, `fast_worm`, `armored_worm`, `underground_worm`, and `dread_worm_titan` in `enemies.ts`.
- **Reason:** Existing `towers.ts` caps at Lv.2 (`upgrades` tuple of 2) and lacks `rocket_launcher`; `enemies.ts` lacks `underground_worm` and V2 worm roster.
- **Relevant source files:** `src/game/types.ts`, `src/game/data/towers.ts`, `src/game/data/enemies.ts`
- **Expected files (new):** None
- **Dependencies:** `T2-04`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** All 4 MVP towers define 3 upgrade levels (`PROPOSED` stats from Section 12) and all 5 enemies define HP, armor, speed, structure DPS, and `EnemyAnimState` metadata.
- **Required tests:** `tsc --noEmit` + catalog integrity unit test
- **Potential risks:** Legacy save/UI references to `frost_spire` or `acorn_gatling` breaking if ID aliases aren't mapped cleanly.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(3 of 4 tower archetypes & 4 V1 enemies exist; Lv.3, Rocket, Underground Worm `PLANNED`)*

#### `T3-02` — Implement `targeting.ts` (`first/strongest/closest/last`, LOS & Underground Rules)
- **Task ID:** `T3-02`
- **Title:** Extract and extend `targeting.ts` with `'last'` priority, earth LOS raycast, and soil penetration
- **Description:** Create `src/game/rules/targeting.ts` handling all 4 targeting priorities (using `RouteGraph` remaining distance for `'first'`/`'last'`), `SideTerrain` solid-earth LOS blocking for `Machine Gun`, open-sky/underground filtering for `Mortar`/`Rocket`, and `penetratesSoil` for `Tesla`.
- **Reason:** Currently `pickTarget()` (`simulation.ts` L1018–1047) has no `'last'`, no terrain LOS raycast, and no subterranean rules.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/rules/routeGraph.ts`, `src/game/terrain/SideTerrain.ts`
- **Expected files (new):** `src/game/rules/targeting.ts`
- **Dependencies:** `T3-01`
- **Priority:** `P0`
- **Complexity:** `L`
- **Acceptance criteria:** Surface `MG` cannot shoot through thick terrain cliffs; `Mortar`/`Rocket` ignore deep underground worms; `Tesla` zaps underground targets within range; `'last'` picks farthest remaining graph distance.
- **Required tests:** `tower_combat.test.ts` testing LOS occlusion, underground exclusion, Tesla penetration, and all 4 priorities
- **Potential risks:** Overly sensitive raycasts blocking `MG` shots along slightly bumpy flat ground if surface margin (`~10px`) isn't tuned.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(`first`/`strongest`/`closest` exist in `simulation.ts`; LOS, underground, and `'last'` `PLANNED`)*

#### `T3-03` — Enforce Pad Elevation Compatibility (`OD-05`) & `Lv.1 → Lv.2 → Lv.3` Upgrade Path
- **Task ID:** `T3-03`
- **Title:** Enforce pad tower restrictions (`pad_ug_1/2`) and sequential Lv.1–3 tower upgrades
- **Description:** Enforce `allowedTowers` / `requiresOpenSky` on build pads (allowing only `Machine Gun` & `Tesla` in `pad_ug_1`/`pad_ug_2` per `OD-05`) and update `upgradeTower()` (`simulation.ts` L419–449) to step sequentially through `Lv.1 → Lv.2 → Lv.3` plus guided `Rocket Launcher` projectile homing.
- **Reason:** Underground caverns logically block high-arc Mortar/Rocket trajectories, and MVP requires 3 upgrade levels per tower.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/data/towers.ts`
- **Expected files (new):** None
- **Dependencies:** `T3-01`
- **Priority:** `P1`
- **Complexity:** `M`
- **Acceptance criteria:** Attempting to place `Mortar` or `Rocket Launcher` on `pad_ug_1`/`pad_ug_2` fails cleanly; valid towers upgrade `1 → 2 → 3` with updated DPS/range/special effects and homing rockets hit moving targets.
- **Required tests:** `tower_combat.test.ts` covering pad compatibility, Lv.3 upgrade math, and Rocket homing impact
- **Potential risks:** Rocket missiles overshooting fast-moving `Fast Worm` targets if turn rate / velocity lerp is too loose.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(Lv.1→2 upgrade exists; Lv.3, Rocket homing, and pad restrictions `PLANNED`)*

#### `T3-04` — Centralize `economyConfig.ts`, `65%/45%` Sell Refund (`OD-02`), & `Air Strike` (`OD-01`)
- **Task ID:** `T3-04`
- **Title:** Create `economyConfig.ts`, implement `65%/45%` sell rules, and update `Air Strike` (`40 Scrap + 14s CD`)
- **Description:** Extract economic constants into `src/game/data/economyConfig.ts`; implement `65%` normal tower sell refund, `45%` rapid-sale mid-wave penalty (`< 3.0s`) with `1.5s` firing-commit lock (`OD-02`), and update `air_strike` to `40 Scrap + 14.0s` cooldown with surface-clamped `targetY <= 445` (`OD-01`).
- **Reason:** Replaces scattered hardcoded constants (`0.7` sell refund in `simulation.ts` L459) and stops mid-wave tower-juggling exploits.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/data/weapons.ts`, `src/game/data/levels.ts`
- **Expected files (new):** `src/game/data/economyConfig.ts`
- **Dependencies:** `T3-01`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Normal sell refunds `65%`; rapid mid-wave sell refunds `45%`; Air Strike cannot fire without both `40 Scrap` and `0s` cooldown and always spawns sky bombs above the subterranean ceiling.
- **Required tests:** `tower_combat.test.ts` verifying sell refund math, rapid-sell threshold, Air Strike cost+CD gate, and `targetY` clamp
- **Potential risks:** Pending Owner sign-off on `OD-01`, `OD-02`, and `OD-14` (keeping/gating `Bazooka`/`Cluster`/`Mole Drill`).
- **Current status:** `PARTIALLY_IMPLEMENTED` *(`air_strike` and `70%` sell exist; centralized config, `65%/45%`, and `40 Scrap / 14s` `PLANNED`)*

---

### Phase 4 — Destructible Structures, Safe Rerouting & Persistence V2

#### `T4-01` — Implement `StructureManager` (`8` Independent `DestructibleStructure` Entities)
- **Task ID:** `T4-01`
- **Title:** Create `structures.ts` tracking 8 Green Valley structures and 4 damage stages
- **Description:** Create `src/game/rules/structures.ts` managing `bridge_left_upper`, `bridge_right_upper`, `bar_left_main`, `bar_right_main`, `bulk_left_under`, `bulk_right_under`, `struct_deck_left`, and `struct_deck_right` with HP, damage stages (`intact → cracked → critical → collapsed`), and discrete events (`structure_damaged`, `structure_collapsed`).
- **Reason:** Separates route-critical gameplay structures from cosmetic `SideTerrain` craters.
- **Relevant source files:** `src/game/types.ts`, `src/game/data/greenValleyMap.ts`
- **Expected files (new):** `src/game/rules/structures.ts`
- **Dependencies:** `T2-01`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Structure damage transitions accurately across `100% / 60% / 25% / 0%` thresholds without mutating `SideTerrain` cells.
- **Required tests:** Unit tests verifying damage application, stage transitions, and event emission
- **Potential risks:** Desync between `StructureManager` state and `RouteGraph` conditional edge availability if not updated in lockstep per tick.
- **Current status:** `PLANNED`

#### `T4-02` — Integrate Intact Barricade & Bulkhead Blocking into Enemy Traversal
- **Task ID:** `T4-02`
- **Title:** Implement enemy barrier halting, `attacking` animation state, and breach transition
- **Description:** Update `stepEnemies()` in `simulation.ts` so enemies approaching an edge with an intact `blockingStructureId` halt cleanly at `stopOffsetX`, switch to `animState = 'attacking'`, deal `structureDps`, and resume marching once `structure.hp === 0`.
- **Reason:** Makes Main Ground barricades and Underground bulkheads genuine tactical delay points.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/rules/structures.ts`, `src/game/rules/routeGraph.ts`
- **Expected files (new):** None
- **Dependencies:** `T4-01`, `T2-02`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** Multiple stacked worms queue/bite cleanly without jitter, break the barrier deterministically, and immediately advance down the newly opened edge.
- **Required tests:** `destruction_integrity.test.ts` verifying barrier stop, `attacking` state, DPS accumulation, and post-breach march
- **Potential risks:** Overlapping enemy sprites piling on identical `x` coordinates when stopped at a barricade.
- **Current status:** `PLANNED`

#### `T4-03` — Implement `RouteIntegrityResolver` for Bridge Drops (`OD-06`) & Deck Collapse (`OD-03`)
- **Task ID:** `T4-03`
- **Title:** Implement deterministic bridge collapse fallback (`drop_fall`) and `struct_deck` 70% tower salvage
- **Description:** Implement deterministic collapse handling in `routeGraph.ts` / `simulation.ts`: enemies on a collapsed bridge with `progress01 >= 0.72` hop forward, `< 0.72` execute `drop_fall` (`18` fall dmg, `0` for `Fast Worm`) onto `Main Ground` below; collapsing `struct_deck_left/right` sells/salvages the perched tower at `70%` (`OD-03`) and locks the pad until repaired.
- **Reason:** Ensures terrain/structure destruction creates exciting emergent tactics with zero stuck, frozen, or teleporting enemies.
- **Relevant source files:** `src/game/rules/routeGraph.ts`, `src/game/rules/simulation.ts`, `src/game/rules/structures.ts`
- **Expected files (new):** None
- **Dependencies:** `T4-01`, `T2-02`, `T3-03`
- **Priority:** `P0`
- **Complexity:** `L`
- **Acceptance criteria:** Simultaneous bridge/deck collapses processed in sorted ID order leave zero stuck enemies, zero infinite loops (`visitedNodeIds` guard), accurate salvage Scrap, and unbroken Citadel paths.
- **Required tests:** `destruction_integrity.test.ts` testing `< 0.72` vs `>= 0.72` bridge collapse, simultaneous multi-collapse, and deck salvage
- **Potential risks:** Falling enemies landing behind an intact `Main Ground` barricade or directly inside a Citadel gate if drop coordinates aren't projected cleanly onto the target `RouteEdge`.
- **Current status:** `PLANNED`

#### `T4-04` — Between-Wave Repairs (`OD-04`), Lane Crater Clamp (`±14px`), and `SAVE_VERSION = 2`
- **Task ID:** `T4-04`
- **Title:** Add `REPAIR_STRUCTURE` / `REPAIR_CITADEL`, lane-safe crater clamping, and `SAVE_VERSION = 2`
- **Description:** Implement between-wave (`!waveActive`) structure rebuild/partial repair + optional Emergency Citadel Patch, clamp `SideTerrain` crater depth within `±14px` along walking lanes, and bump `saveSystem.ts` to `SAVE_VERSION = 2` storing structure HP, pad IDs, Lv.3 towers, and campaign stars.
- **Reason:** Completes persistent V2 state integrity and protects routes from deep cosmetic craters.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/rules/saveSystem.ts`, `src/game/terrain/SideTerrain.ts`
- **Expected files (new):** None
- **Dependencies:** `T4-01`, `T3-04`
- **Priority:** `P1`
- **Complexity:** `M`
- **Acceptance criteria:** Repairs rejected mid-wave and accepted between waves; walking lanes never pit deeper than `±14px`; saving/reloading mid-campaign restores structures, Lv.3 towers, and terrain faithfully.
- **Required tests:** `saveSystem.test.ts` (`SAVE_VERSION = 2` round-trip + corrupted/V1 rejection) & crater depth invariant test
- **Potential risks:** Old V1 `localStorage` saves throwing parse exceptions if migration/fallback reset isn't tested.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(`SAVE_VERSION = 1` & primary/backup keys exist; V2 schema, repairs, and crater clamp `PLANNED`)*

---

### Phase 5 — Expressive Worm Rigs, Multi-Stage Towers, VFX & Audio

#### `T5-01` — Build 8-Layer `Green Valley` Parallax Environment & Underground Cutaway Renderer
- **Task ID:** `T5-01`
- **Title:** Implement `environmentRenderer.ts` 8-layer parallax backdrop, cutaway tunnels, and Citadel damage art
- **Description:** Create `src/game/phaser/environmentRenderer.ts` rendering cached sky/hills/foliage layers, crisp grass/topsoil cutaway ledges, lit subterranean timber corridors, and progressive Central Citadel damage cracks/banners.
- **Reason:** Delivers Worms-inspired cartoon personality while caching static layers to offscreen textures for mobile FPS (`OD-12`).
- **Relevant source files:** `src/game/phaser/BattleScene.ts`, `src/game/terrain/SideTerrain.ts`
- **Expected files (new):** `src/game/phaser/environmentRenderer.ts`
- **Dependencies:** `T1-04`, `T4-01`
- **Priority:** `P1`
- **Complexity:** `L`
- **Acceptance criteria:** Distinct visual hierarchy between sky, Upper Ridges, Main Ground, Citadel, and Underground Cutaway with bold `#1C1917` cartoon outlines and clean offscreen caching.
- **Required tests:** Visual inspection at `1280×720` and `844×390` + draw-call check
- **Potential risks:** Re-rendering full multi-layer geometry every frame will tank mobile frame times if static layers aren't cached into `RenderTexture`/`CanvasTexture`.
- **Current status:** `PLANNED`

#### `T5-02` — Build Articulated 6-State Cartoon Worm Rigs (`wormRigRenderer.ts`)
- **Task ID:** `T5-02`
- **Title:** Implement `wormRigRenderer.ts` multi-segment rigs covering all 5 enemies and 6 animation states
- **Description:** Create `src/game/phaser/wormRigRenderer.ts` drawing expressive multi-segment cartoon worms (helmets, goggles, armored shells, drill noses, Titan crown) driven deterministically by `EnemyInstance.animState` (`idle`, `walking`, `attacking`, `taking_damage`, `death`, `special_ability`).
- **Reason:** Locked V2 spec requires expressive Worms-inspired animated characters with all 6 readable animation states.
- **Relevant source files:** `src/game/phaser/BattleScene.ts`, `src/game/types.ts`
- **Expected files (new):** `src/game/phaser/wormRigRenderer.ts`
- **Dependencies:** `T3-01`, `T4-02`
- **Priority:** `P1`
- **Complexity:** `L`
- **Acceptance criteria:** Every enemy class is identifiable by silhouette alone at `1280×720` fit, and all 6 states animate cleanly without allocating unbounded graphics objects per frame.
- **Required tests:** Visual wave test inspecting idle, march, barrier bite, hit-flash, death pop, and boss bellow/drill/hop poses
- **Potential risks:** Per-frame Phaser `Graphics.clear()` redraws on 30+ simultaneous worms hurting mobile FPS unless pooled or lightly textured.
- **Current status:** `PLANNED`

#### `T5-03` — Build `Lv.1–Lv.3` Tower Art, Projectile VFX, and Structure Damage Stages (`towerRenderer.ts`)
- **Task ID:** `T5-03`
- **Title:** Implement `towerRenderer.ts` multi-stage tower evolutions, Air Strike flares, and structure damage VFX
- **Description:** Create `src/game/phaser/towerRenderer.ts` drawing visually distinct `Lv.1 → Lv.2 → Lv.3` turrets (`Machine Gun` rotary barrels, `Mortar` tubes, `Rocket Launcher` quad/twin pods, `Tesla` coils), muzzle recoil, homing missile trails, Air Strike warning flare + bombs, and `intact/cracked/critical/collapsed` bridges/barricades.
- **Reason:** Players must recognize tower upgrade level and impending bridge collapse at a glance.
- **Relevant source files:** `src/game/phaser/BattleScene.ts`, `src/game/rules/structures.ts`
- **Expected files (new):** `src/game/phaser/towerRenderer.ts`
- **Dependencies:** `T3-01`, `T4-01`
- **Priority:** `P1`
- **Complexity:** `M`
- **Acceptance criteria:** Upgrading Lv.1→2→3 produces unmistakable barrel/coil growth; structures visibly crack at `<60%`, shake/spark at `<25%`, and shatter on collapse using the pooled 96-particle ring.
- **Required tests:** Browser visual verification of Lv.1–3 towers, Air Strike, and structure collapse
- **Potential risks:** Cluttered VFX obscuring enemy silhouettes during Wave 5 Boss fights.
- **Current status:** `PLANNED`

#### `T5-04` — Expand Web Audio `SoundEngine` with V2 Combat & Structure SFX
- **Task ID:** `T5-04`
- **Title:** Add `rocket`, `air_strike` siren/cadence, `structure_crack`, `structure_collapse`, and `repair` SFX
- **Description:** Extend `src/game/audio/soundEngine.ts` with synthesized Web Audio profiles for Rocket launches, Air Strike siren + 5-bomb impact cascade, wood/steel crack, collapse rumble, and repair metallic clink, wired to `BattleScene.consumeEvents()`.
- **Reason:** Audio feedback communicates off-focus bridge collapses and Air Strikes immediately with zero external audio assets.
- **Relevant source files:** `src/game/audio/soundEngine.ts`, `src/game/phaser/BattleScene.ts`
- **Expected files (new):** None
- **Dependencies:** `T3-04`, `T4-01`
- **Priority:** `P2`
- **Complexity:** `S`
- **Acceptance criteria:** Every new `GameEvent` emits a clean non-clipping procedural sound when unmuted and stays completely silent when muted.
- **Required tests:** Static typecheck + browser audio-event smoke check
- **Potential risks:** Overlapping 5-bomb Air Strike audio nodes saturating Web Audio gain without a master compressor/limiter.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(procedural `SoundEngine` exists; V2 SFX profiles `PLANNED`)*

---

### Phase 6 — Mobile-First Landscape UI/UX & Full Screen Suite

#### `T6-01` — Build Custom Cartoon SVG Icon Library (`GameIcons.tsx`)
- **Task ID:** `T6-01`
- **Title:** Author crisp custom SVG UI icons (`GameIcons.tsx`) with zero emojis
- **Description:** Create `src/components/GameIcons.tsx` providing bold-outlined cartoon SVGs for all 4 towers, 5 enemy classes, Air Strike, 3 route badges (`Upper`, `Main`, `Underground`), Scrap, Citadel Shield, Targeting modes, Zoom/Reset, and Audio/Pause controls.
- **Reason:** Locked V2 brief prohibits emojis as final UI art and requires sharp mobile readability.
- **Relevant source files:** `src/components/GameHud.tsx`, `src/components/TitleScreen.tsx`
- **Expected files (new):** `src/components/GameIcons.tsx`
- **Dependencies:** `T3-01`
- **Priority:** `P1`
- **Complexity:** `M`
- **Acceptance criteria:** Zero raw emoji glyphs remain in any HUD, menu, or modal component; SVG icons scale cleanly down to `20px–44px`.
- **Required tests:** `tsc --noEmit` + grep audit for emoji characters across `src/components/`
- **Potential risks:** Inline SVG complexity slightly bloating initial React bundle if poorly structured.
- **Current status:** `PLANNED`

#### `T6-02` — Build Menu Navigation Suite (Title, Level Select, Workshop, Settings)
- **Task ID:** `T6-02`
- **Title:** Implement Main Menu, Level Select (`Green Valley`), Workshop (`OD-14`), and Settings screens
- **Description:** Update `TitleScreen.tsx` and create `LevelSelectModal.tsx`, `WorkshopModal.tsx`, and `SettingsModal.tsx` wired through `App.tsx`, exposing Play `Green Valley`, Field Manual / Upgrade Workshop (`OD-14`), Co-op lobby, and Audio / Zoom / Reduced-Motion toggles.
- **Reason:** Required full screen suite in `implementation_plan_v2.md` Section 20.
- **Relevant source files:** `src/App.tsx`, `src/components/TitleScreen.tsx`, `src/components/GameModals.tsx`
- **Expected files (new):** `src/components/LevelSelectModal.tsx`, `src/components/WorkshopModal.tsx`, `src/components/SettingsModal.tsx`
- **Dependencies:** `T6-01`, `T4-04`
- **Priority:** `P1`
- **Complexity:** `L`
- **Acceptance criteria:** Players navigate seamlessly between Title, Level Select, Workshop, Settings, Co-op, and active `Green Valley` match with `>= 44×44px` buttons and zero isometric selection.
- **Required tests:** Playwright menu navigation & settings persistence flow test
- **Potential risks:** `OD-14` Workshop persistence model must be decided before finalizing whether upgrades are informational previews or permanent meta-perks.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(`TitleScreen` & `GameModals` exist with V1 iso maps; Level Select/Workshop/Settings screens `PLANNED`)*

#### `T6-03` — Redesign Mobile-First `GameHud.tsx` (`<= 48px` Top Bar, `<= 86px` Dock, `>= 70%` Clear View)
- **Task ID:** `T6-03`
- **Title:** Redesign `GameHud.tsx` into lean Top Bar + Bottom Contextual Dock + Portrait Banner (`OD-15`)
- **Description:** Refactor `GameHud.tsx` and `index.css` so Top Bar fits in `<= 48px` (`HP`, `Scrap`, `Wave`, `Enemies`, `1x/2x`, `Mute`, `Pause`), Bottom Contextual Dock fits in `<= 86px` with contextual tabs (`Towers`, `Abilities`, `Defenses`) + `Launch Wave` CTA, Accessibility `Reset View` trigger, and a dismissible Portrait Rotate hint (`OD-15`).
- **Reason:** Existing HUD exposes 8+ tools simultaneously and lacks formal `>= 70%` unobstructed battlefield enforcement on `844×390` phones.
- **Relevant source files:** `src/components/GameHud.tsx`, `src/index.css`, `src/App.tsx`
- **Expected files (new):** None
- **Dependencies:** `T6-01`, `T2-04`
- **Priority:** `P0`
- **Complexity:** `L`
- **Acceptance criteria:** Unobstructed battlefield occupies `>= 70%` of viewport height/area on `844×390` and `1280×720`; all interactive controls measure `>= 44×44 CSS px`; zero horizontal overflow.
- **Required tests:** Playwright DOM bounding-box assertion (`>= 70%` clear area & `>= 44px` controls)
- **Potential risks:** Small landscape screens (`360px–390px` height) crowding bottom dock tabs if padding/font scale isn't responsive (`clamp()`).
- **Current status:** `PARTIALLY_IMPLEMENTED` *(44px button classes exist in V1 `GameHud.tsx`; lean V2 bands & tabs `PLANNED`)*

#### `T6-04` — Implement Tap-Pad Range/Route Preview, Lv.1–3 Inspector & Between-Wave Repair UI
- **Task ID:** `T6-04`
- **Title:** Wire tap-pad preview (`Range + Covered Routes`), Tower Inspector, and Structure Repair UI
- **Description:** Connect `GameHud.tsx`, `App.tsx`, and `BattleScene.ts` for two-step tap-to-build (tap Tower → compatible pads pulse → tap pad shows exact Range Ring + highlighted covered Route edges → Confirm), compact Tower Inspector (`Lv.1–3 Upgrade`, `4 Targeting Priorities`, `Sell 65%/45%`), and between-wave Repair badges on damaged structures/Citadel.
- **Reason:** Essential touch-first ergonomics eliminating accidental misbuilds on mobile screens.
- **Relevant source files:** `src/components/GameHud.tsx`, `src/App.tsx`, `src/game/phaser/BattleScene.ts`
- **Expected files (new):** None
- **Dependencies:** `T6-03`, `T3-03`, `T4-04`
- **Priority:** `P0`
- **Complexity:** `L`
- **Acceptance criteria:** Tapping a tower card highlights valid pads and dims incompatible ones (`pad_ug_1/2` for Mortar/Rocket); tapping a pad displays range & route coverage before purchase; tapping an existing tower opens Inspector with upgrade, priority cycle, and sell refund preview.
- **Required tests:** Playwright interactive build, upgrade to Lv.3, priority switch, sell, and between-wave repair E2E
- **Potential risks:** Phaser canvas pointer events colliding with floating React Inspector popover if `stopPropagation` / hit-area bounds overlap.
- **Current status:** `PLANNED`

---

### Phase 7 — Economy Simulation, Balancing & Co-Op Sync Validation

#### `T7-01` — Build Headless 5-Wave Strategy & Economy Simulator (`economySimulation.test.ts`)
- **Task ID:** `T7-01`
- **Title:** Implement automated headless 5-wave economy & balance test harness
- **Description:** Create `src/game/rules/economySimulation.test.ts` executing deterministic headless runs of all 5 `Green Valley` waves across 3 distinct winning build strategies (e.g., Ridge+Mortar, Dual-MG+Tesla, Rocket+AirStrike) plus an AFK zero-tower baseline.
- **Reason:** Converts `PROPOSED` provisional stats in `implementation_plan_v2.md` into empirically verified balance before release.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/data/economyConfig.ts`, `src/game/data/towers.ts`, `src/game/data/enemies.ts`, `src/game/data/levels.ts`
- **Expected files (new):** `src/game/rules/economySimulation.test.ts`
- **Dependencies:** `T3-04`, `T4-03`
- **Priority:** `P0`
- **Complexity:** `M`
- **Acceptance criteria:** All 3 distinct strategies win Wave 5 with `4–16` Citadel HP remaining (`<= 80%` HP variance); zero-tower run loses cleanly by Wave 3–4.
- **Required tests:** `npx tsx --test src/game/rules/economySimulation.test.ts`
- **Potential risks:** Provisional wave HP/Scrap values proving slightly too generous or punishing on Wave 3 Underground worms, requiring `T7-02` tuning.
- **Current status:** `PLANNED`

#### `T7-02` — Tune `PROPOSED` Balance Numbers Based on Simulation Data
- **Task ID:** `T7-02`
- **Title:** Calibrate final MVP stats in `economyConfig.ts`, `towers.ts`, `enemies.ts`, and `levels.ts`
- **Description:** Adjust any unbalanced `PROPOSED` tower, enemy, Air Strike, or wave reward constants surfaced by `T7-01` and update `implementation_plan_v2.md` statuses once approved by Owner.
- **Reason:** Eliminates dominant single-tower cheese builds and guarantees `Air Strike` + `Rocket Launcher` feel rewarding.
- **Relevant source files:** `src/game/data/economyConfig.ts`, `src/game/data/towers.ts`, `src/game/data/enemies.ts`, `src/game/data/levels.ts`
- **Expected files (new):** None
- **Dependencies:** `T7-01`
- **Priority:** `P1`
- **Complexity:** `M`
- **Acceptance criteria:** Tuned numbers pass `economySimulation.test.ts` and `levelValidator.ts` with meaningful choices across all 4 towers.
- **Required tests:** `economySimulation.test.ts` + full unit suite
- **Potential risks:** Changing wave HP or Scrap bounties breaking earlier hardcoded assertion values in unit tests if tests don't read from config.
- **Current status:** `PLANNED`

#### `T7-03` — Update Express `server.ts` & `MultiplayerClient` for `Green Valley` V2 Relay (`OD-08..11`)
- **Task ID:** `T7-03`
- **Title:** Update `server.ts` `VALID_LEVELS`, V2 command whitelist, and deterministic match seed relay
- **Description:** Update `server.ts` L11 (`VALID_LEVELS` → include `green_valley`), extend `NetCommand` validation to relay `REPAIR_STRUCTURE`, `REPAIR_CITADEL`, and `SET_TARGETING`, emit deterministic `rngSeed` on room join, and document client-side 1P independence (`OD-08`–`OD-11`).
- **Reason:** Current `server.ts` (`POST /api/rooms` L106–109) silently falls back to `'sunken_terraces'` when `'green_valley'` is requested (because `'green_valley'` is missing from `VALID_LEVELS` at L11) and `VALID_CMD_TYPES` doesn't recognize V2 structure/targeting commands.
- **Relevant source files:** `server.ts`, `src/game/net/multiplayerClient.ts`, `src/game/types.ts`
- **Expected files (new):** None
- **Dependencies:** `T4-04`, `T6-04`
- **Priority:** `P2`
- **Complexity:** `M`
- **Acceptance criteria:** Single-player boots & completes matches with `server.ts` offline; 2P rooms accept `green_valley`, broadcast V2 commands cleanly, and deliver identical `rngSeed` to both peers.
- **Required tests:** `multiplayerSync.test.ts` API + command serialization tests
- **Potential risks:** Divergent client clocks or `Math.random()` leakage causing subtle desync between P1 and P2.
- **Current status:** `PARTIALLY_IMPLEMENTED` *(command relay & `seenCmdIds` exist; V2 level IDs, commands, and seed sync `PLANNED`)*

#### `T7-04` — Validate Deterministic 2P Command Replay & Dual-Browser Co-Op Smoke Test
- **Task ID:** `T7-04`
- **Title:** Verify P1/P2 deterministic simulation hash parity and dual-browser co-op relay
- **Description:** Create `src/game/net/multiplayerSync.test.ts` asserting two independent `GameSimulation` instances fed identical `NetCommand` logs produce identical state hashes after 5 waves + collapses, plus a 2-tab Playwright SSE/WebRTC room test.
- **Reason:** Proves command-relay co-op works deterministically without blocking 1P or requiring V1.1 server authority prematurely.
- **Relevant source files:** `src/game/rules/simulation.ts`, `src/game/net/multiplayerClient.ts`, `server.ts`
- **Expected files (new):** `src/game/net/multiplayerSync.test.ts`
- **Dependencies:** `T7-03`
- **Priority:** `P2`
- **Complexity:** `M`
- **Acceptance criteria:** Dual headless replays match 100% on Citadel HP, Scrap, structure HP, and enemy states; dual Playwright contexts sync tower builds and wave launches with zero unhandled rejections.
- **Required tests:** `npx tsx --test src/game/net/multiplayerSync.test.ts` + 2-context Playwright smoke test
- **Potential risks:** Any hidden `Date.now()` or floating-point drift in UI callbacks leaking back into `GameSimulation` state.
- **Current status:** `PLANNED`

---

### Phase 8 — Browser QA, Mobile Profiling & Release Candidate

#### `T8-01` — Execute Complete Static, Unit, Build, and Production Server Gates
- **Task ID:** `T8-01`
- **Title:** Run all unit suites, `tsc --noEmit`, `vite build`, and production `npm start` smoke check
- **Description:** Run the entire automated test suite (`simulation`, `route_graph`, `tower_combat`, `destruction_integrity`, `economySimulation`, `saveSystem`, `multiplayerSync`), `tsc --noEmit`, `npm run build`, and verify production server serves built `dist/` cleanly.
- **Reason:** Hard verification gate prior to browser E2E and release sign-off.
- **Relevant source files:** `package.json`, `server.ts`, all `src/**/*.test.ts`
- **Expected files (new):** None
- **Dependencies:** Phases 1–7 (`T0-01`–`T7-04`)
- **Priority:** `P0`
- **Complexity:** `S`
- **Acceptance criteria:** `0` failing tests, `0` TypeScript errors, clean `vite build`, and HTTP `200` on `/` and `/api/health` in production mode.
- **Required tests:** Full `npm test`, `npm run lint`, `npm run build`, `npm start` smoke
- **Potential risks:** Production static file path resolution in `server.ts` differing from Vite dev middleware.
- **Current status:** `PLANNED`

#### `T8-02` — Execute End-to-End Browser QA (`1280×720` Desktop & `844×390` Mobile Landscape)
- **Task ID:** `T8-02`
- **Title:** Run full Playwright E2E campaign playthrough (Menu → Waves 1–5 → Collapse → Victory/Defeat)
- **Description:** Run headless Chromium tests across `1280×720` and `844×390` verifying Title → `Green Valley` boot, pad highlights, tower upgrades Lv.1→3, Air Strike, bridge collapse reroute, Wave 5 Boss defeat & Victory/Defeat modals, `>= 70%` clear viewport, and `>= 44px` hitboxes.
- **Reason:** Validates real DOM/Phaser canvas integration across primary desktop and mobile landscape targets.
- **Relevant source files:** Running app on `localhost:3000`
- **Expected files (new):** Optional `tests/e2e/greenValley.spec.ts`
- **Dependencies:** `T8-01`
- **Priority:** `P0`
- **Complexity:** `L`
- **Acceptance criteria:** Zero `console.error` or `pageerror` events, zero clipped buttons, verified `>= 70%` battlefield visibility, and successful Victory + Defeat state transitions.
- **Required tests:** Playwright E2E suite + visual screenshot audit
- **Potential risks:** Mobile touch-tap timings vs. mouse click handlers on Phaser canvas objects.
- **Current status:** `PLANNED`

#### `T8-03` — Profile Wave 5 Boss + Air Strike Performance & Memory Stability (`OD-12`)
- **Task ID:** `T8-03`
- **Title:** Measure frame times, draw-call stability, and heap growth under peak Wave 5 load
- **Description:** Record Chrome DevTools / Playwright performance trace during Wave 5 Boss + simultaneous 3-route worms + Air Strike + bridge collapse, verifying desktop `<= 16.67ms` (`60 FPS`), mobile CPU-throttled `<= 33.3ms` (`30 FPS` floor), and flat particle/graphics memory.
- **Reason:** Prevents mobile overheating or frame drops during peak Wave 5 action.
- **Relevant source files:** `src/game/phaser/BattleScene.ts`, `environmentRenderer.ts`, `wormRigRenderer.ts`, `towerRenderer.ts`
- **Expected files (new):** None
- **Dependencies:** `T8-02`
- **Priority:** `P1`
- **Complexity:** `M`
- **Acceptance criteria:** Frame-time targets met without GC stalls or unbounded heap/texture growth across 2 consecutive matches.
- **Required tests:** Browser Performance Trace + 2-match memory snapshot comparison
- **Potential risks:** Unpooled Phaser `Text` popups or frequent dirty terrain chunk redraws spiking frame times on Wave 5 explosions.
- **Current status:** `PLANNED`

#### `T8-04` — Finalize Provenance, Changelog & V2 Doc Synchronization for RC Sign-Off
- **Task ID:** `T8-04`
- **Title:** Update `ASSET_PROVENANCE.md`, `README.md`, `CHANGELOG.md`, `TEST_STRATEGY.md`, and `IMPLEMENTATION_EVIDENCE.md`
- **Description:** Update project documentation with final verified test outputs, build artifact statuses, exact commercial provenance clearances (`ASSET_PROVENANCE.md` `.jpg` assets), and release notes for MVP 1.0 Release Candidate.
- **Reason:** Ensures repository docs match shipped RC code 1:1 before GitHub release tag.
- **Relevant source files:** `README.md`, `CHANGELOG.md`, `ASSET_PROVENANCE.md`, `TEST_STRATEGY.md`, `IMPLEMENTATION_EVIDENCE.md`, `OPEN_DECISIONS.md`
- **Expected files (new):** None
- **Dependencies:** `T8-03`
- **Priority:** `P1`
- **Complexity:** `S`
- **Acceptance criteria:** Zero contradictions between source code, verified test logs, provenance records, and V2 documentation; all `OD-*` items resolved or explicitly marked deferred.
- **Required tests:** Cross-document link & numerical audit + clean `npm test && npm run lint && npm run build`
- **Potential risks:** Leaving stale `PROPOSED` tags or unverified test statements in release notes.
- **Current status:** `PLANNED`
