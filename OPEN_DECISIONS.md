# OPEN DECISIONS REGISTER (`OPEN_DECISIONS.md`)

**Authoritative Companion To:** [`implementation_plan_v2.md`](./implementation_plan_v2.md)  
**Policy:** Every item below represents a provisional (`PROPOSED`), unresolved, or deferred product/architecture decision surfaced during the V2 audit. **Do not treat `PROPOSED` values as `APPROVED` until signed off by the Product Owner.**

---

## Decision Summary Index

| ID | Topic | Scope Phase | Approval Needed | Current Status |
| :--- | :--- | :--- | :--- | :--- |
| `OD-01` | Air Strike cost & cooldown rule | Phase 3 (`T3-04`) | Yes | `OPEN — PROPOSED` |
| `OD-02` | Tower sell refund & rapid-sale anti-exploit penalty | Phase 3 (`T3-04`) | Yes | `OPEN — PROPOSED` |
| `OD-03` | Tower salvage % on `struct_deck` collapse | Phase 4 (`T4-03`) | Yes | `OPEN — PROPOSED` |
| `OD-04` | Rebuilding destroyed structures/pads & repair timing/cost | Phase 4 (`T4-04`) | Yes | `OPEN — PROPOSED` |
| `OD-05` | Underground alcove tower restrictions (`pad_ug_1/2`) | Phase 3 (`T3-03`) | Yes | `OPEN — PROPOSED` |
| `OD-06` | Route graph bridge collapse transition threshold (`progress01`) | Phase 4 (`T4-03`) | Yes | `OPEN — PROPOSED` |
| `OD-07` | Enemy movement between route nodes & crater clamping | Phase 2 (`T2-02`) | Recommended | `OPEN — PROPOSED` |
| `OD-08` | Multiplayer authority model (1P offline vs. server authority) | Phase 7 (`T7-03`) | Confirm MVP Deferral | `OPEN — PROPOSED` |
| `OD-09` | Multiplayer synchronization strategy (`NetCommand` + seed) | Phase 7 (`T7-03/04`) | Confirm MVP Scope | `OPEN — PROPOSED` |
| `OD-10` | Reconnection & live mid-match state snapshot recovery | Post-MVP (`V1.1`) | Confirm Deferral | `OPEN — DEFERRED_TO_V1.1` |
| `OD-11` | Server validation of incoming multiplayer commands | Phase 7 (`T7-03`) | Confirm MVP Scope | `OPEN — PROPOSED` |
| `OD-12` | Mobile performance targets & rendering optimization budget | Phase 5 & 8 (`T8-03`) | Recommended | `OPEN — PROPOSED` |
| `OD-13` | Legacy isometric levels (`IsometricTerrain.ts`) archival vs. deletion | Phase 1 (`T1-03`) | Yes | `OPEN — REQUIRES_APPROVAL` |
| `OD-14` | Secondary tactical weapons & Workshop meta-progression model | Phase 3 & 6 (`T3-04`, `T6-02`) | Yes | `OPEN — REQUIRES_APPROVAL` |
| `OD-15` | Portrait mobile orientation support scope | Phase 6 (`T6-03`) | Yes | `OPEN — REQUIRES_APPROVAL` |

---

## Detailed Open Decisions (11 Required Fields Each)

### `OD-01`: Air Strike Cost and Cooldown Rule
- **Decision ID:** `OD-01`
- **Topic:** Air Strike economy cost (`Scrap`) and cooldown gating (`implementation_plan_v2.md` Section 19)
- **Current situation:** Existing `src/game/data/weapons.ts` L55–71 implements `air_strike` at `35 Scrap`, `11.0s` cooldown, `5` rockets, `44` damage, `54px` splash, and requires `apCost: 2` in `turn_tactical` mode. V2 proposes `40 Scrap + 14.0s` cooldown and clamping `targetY <= 445`.
- **Why it matters:** Because `Air Strike` is the signature MVP tactical ability, making it cooldown-only allows zero-cost spam, while pricing it too high makes Wave 5 Boss spikes feel frustrating.
- **Available options:**
  - *Option A (Hybrid Scrap + Cooldown — `PROPOSED`):* **`40 Scrap` AND `14.0s` cooldown**, starting ready at Wave 1, clamped above subterranean ceiling (`targetY <= 445`).
  - *Option B (Preserve Existing V1 Cost):* Keep `35 Scrap + 11.0s` cooldown from `weapons.ts`.
  - *Option C (Cooldown-Only Ability, 0 Scrap):* Free tactical strike on an `18.0s–22.0s` timer.
- **Pros and cons:** Option A balances wave-clearing power with real tower-vs-strike spending decisions; Option B risks trivializing Wave 4 Armored packs if paired with high Wave Scrap rewards; Option C detaches Air Strike from the Scrap economy altogether.
- **Recommended option:** **Option A (`40 Scrap` + `14.0s` Cooldown, `PROPOSED`)**, subject to Phase 7 (`T7-01/02`) simulation validation.
- **Consequences:** Requires updating `WEAPONS_CATALOG.air_strike` and adding subterranean `targetY` clamping in `simulation.ts`.
- **Dependencies:** `T3-04`, `T7-01`, `T7-02`.
- **User approval required:** **Yes** (Owner sign-off on `40 Scrap / 14.0s` final tuning).
- **Current status:** `OPEN — PROPOSED`

---

### `OD-02`: Tower Selling Refund & Rapid-Sale Anti-Exploit Penalty
- **Decision ID:** `OD-02`
- **Topic:** Tower sell refund percentage and mid-wave sell anti-exploit (`implementation_plan_v2.md` Section 18)
- **Current situation:** `src/game/rules/simulation.ts` L455–459 (`sellTower`) currently computes a flat `70%` refund via `Math.round((def.cost + branchCost) * 0.7)`—looking up `def.cost` from `TOWERS_CATALOG[tower.defId]` and `branchCost` from `def.upgrades.find((u) => u.id === tower.branch)?.cost ?? 0` (`TowerInstance` does not store a cumulative `spent` field)—at any time with no cooldown or mid-wave penalty.
- **Why it matters:** A high flat mid-wave refund encourages "tower teleportation" (building on Left flank, firing, selling, and rebuilding on Right flank within the same wave), breaking positional strategy.
- **Available options:**
  - *Option A (Standard `65%` + Rapid Mid-Wave `45%` Penalty — `PROPOSED`):* Refund **`65%`** of invested Scrap normally (`Lv.1–3`), dropping to **`45%`** if sold `< 3.0s` after active-wave placement/upgrade, plus a **`1.5s` firing-commit lock** after firing.
  - *Option B (High Between-Wave `75%` / Low Mid-Wave `50%`):* Reward between-wave repositioning, penalize any active-wave sell.
  - *Option C (Retain Flat `70%`):* Keep current `simulation.ts` behavior unchanged.
- **Pros and cons:** Option A protects accidental misbuilds between waves while neutralizing mid-wave juggling exploits; Option B punishes legitimate emergency mid-wave pivots; Option C remains exploitable.
- **Recommended option:** **Option A (`65%` normal / `45%` rapid mid-wave, `PROPOSED`)**.
- **Consequences:** Requires computing total invested Scrap across V2 `Lv.1–3` levels (e.g., summing `levels[0..level-1].cost` or tracking `investedScrap`), tracking `lastBuiltOrUpgradedAtSec` and `lastFiredAtSec` on `TowerInstance`, and displaying exact refund amount in the Phase 6 Tower Inspector.
- **Dependencies:** `T3-04`, `T6-04`, `T7-01`.
- **User approval required:** **Yes**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-03`: Tower Salvage Percentage on `DestructibleStructure` Collapse
- **Decision ID:** `OD-03`
- **Topic:** Scrap salvage refunded when `struct_deck_left` (`pad_il_1`) or `struct_deck_right` (`pad_ir_1`) collapses (`implementation_plan_v2.md` Section 9 & 11)
- **Current situation:** `DestructibleStructure` entities do not exist in current code; V2 introduces two collapsible timber overlook decks (`struct_deck_left`, `struct_deck_right`) supporting high-value towers.
- **Why it matters:** Losing a `Lv.3` tower (`~220–340 Scrap`) permanently with `0%` refund feels punitive on mobile, whereas `100%` refund removes any incentive to protect or repair the deck.
- **Available options:**
  - *Option A (`70%` Emergency Salvage — `PROPOSED`):* When a supporting deck collapses, the mounted tower breaks and auto-salvages **`70%`** of total invested Scrap back to the player.
  - *Option B (`50%` Salvage):* Harsher penalty matching risky perch placement.
  - *Option C (`0%` Total Loss, Recoverable on Rebuild):* Tower disappears or disables until deck is rebuilt (`100%` loss if un-rebuilt).
- **Pros and cons:** Option A keeps matches recoverable after a sudden Boss shockwave while still punishing neglect (`30%` Scrap lost + lost position until wave end); Option B may cause instant restarts on Wave 5; Option C risks soft-locking players low on Scrap.
- **Recommended option:** **Option A (`70%` Salvage, `PROPOSED`)**.
- **Consequences:** `StructureManager` collapse handler must check bound `pad_il_1`/`pad_ir_1` towers and credit `70%` of total invested Scrap (`Math.round(investedScrap * 0.7)`, summing V2 `Lv.1–3` costs analogously to `(def.cost + branchCost)` in current `sellTower`) before clearing the pad.
- **Dependencies:** `T4-01`, `T4-03`, `T7-01`.
- **User approval required:** **Yes**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-04`: Rebuilding Destroyed Structures / Tower Pads & Repair Rules
- **Decision ID:** `OD-04`
- **Topic:** Repair timing, prorated partial repair vs. full rebuild cost of destroyed bridges, barricades, bulkheads, and tower decks (`implementation_plan_v2.md` Section 9 & 18)
- **Current situation:** No structure repair mechanics exist in V1 code. V2 proposes between-wave-only repairs (`35–55 Scrap` full rebuild, prorated partial repair `min 10 Scrap`).
- **Why it matters:** Allowing mid-wave instant barricade rebuilds lets players stall Armored Worms indefinitely at `40 Scrap` per rebuild; banning rebuilds permanently leaves collapsed overlook decks dead for the rest of the match.
- **Available options:**
  - *Option A (Between-Wave Repairs Only — `PROPOSED`):* Repairs and rebuilds (`bridge` `45`, `barricade` `40`, `bulkhead` `35`, `tower_deck` `55`) are permitted **only between waves (`!waveActive`)**, including prorated partial repairs (`ceil((1 - hp/maxHp) * cost)`, min `10 Scrap`).
  - *Option B (Mid-Wave Cooldown Repair):* Allow emergency mid-wave repairs with a `20s` cooldown and `+50%` surcharge.
  - *Option C (Permanent Destruction):* Destroyed structures remain broken for the whole match.
- **Pros and cons:** Option A ensures clean deterministic tactics without mid-wave infinite stalling; Option B complicates HUD clutter mid-combat; Option C reduces tactical recovery options on `pad_il_1/ir_1`.
- **Recommended option:** **Option A (Between-Wave Repairs Only, `PROPOSED`)**.
- **Consequences:** `REPAIR_STRUCTURE` command validates `!waveActive`; Phase 6 `Defenses` dock tab / world badges highlight repairable structures during `Prep`.
- **Dependencies:** `T4-04`, `T6-04`, `T7-03`.
- **User approval required:** **Yes**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-05`: Underground Alcove Tower Restrictions (`pad_ug_1` & `pad_ug_2`)
- **Decision ID:** `OD-05`
- **Topic:** Tower compatibility in subterranean alcoves (`implementation_plan_v2.md` Section 11)
- **Current situation:** Current `simulation.ts` allows placing any tower (`mortar_lobber` included) anywhere along the surface X axis. V2 introduces subterranean `pad_ug_1` and `pad_ug_2` inside the cavern (`y = 575`).
- **Why it matters:** Firing high-arc Mortar shells or skyward Rockets inside a stone tunnel ceiling breaks visual logic and side-view physics.
- **Available options:**
  - *Option A (`Machine Gun` & `Tesla` Only — `PROPOSED`):* Underground pads accept **`Machine Gun`** (direct tunnel LOS) and **`Tesla`** (arc coil), dimming/disallowing `Mortar` and `Rocket Launcher` (`requiresOpenSky: true`).
  - *Option B (All Towers Allowed Everywhere):* Ignore ceiling geometry for gameplay convenience.
- **Pros and cons:** Option A strengthens tactical tower identity (`Tesla` and `MG` shine underground while `Mortar` and `Rocket` own Upper Ridge/Overlook arcs); Option B undermines side-view spatial realism.
- **Recommended option:** **Option A (`MG` + `Tesla` Only Underground, `PROPOSED`)**.
- **Consequences:** UI pad-highlight step (`T6-04`) visually dims `pad_ug_1/2` when `Mortar` or `Rocket Launcher` is selected and displays a clear `"Requires Open Sky"` tooltip.
- **Dependencies:** `T1-01`, `T3-03`, `T6-04`.
- **User approval required:** **Yes**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-06`: Route Graph Bridge Collapse Transition Threshold
- **Decision ID:** `OD-06`
- **Topic:** Exact `edgeProgress01` threshold deciding forward-hop vs. `drop_fall` when an upper bridge collapses (`implementation_plan_v2.md` Section 8)
- **Current situation:** No `RouteGraph` or collapsible bridge exists yet in code. V2 proposes `progress01 >= 0.72` hops forward to destination ridge node, while `< 0.72` triggers deterministic `drop_fall` onto Main Ground below.
- **Why it matters:** Ambiguous mid-bridge collapse rules are a top source of frozen enemies, soft-locks, or unfair teleportation in multi-tier games.
- **Available options:**
  - *Option A (`progress01 >= 0.72` Hop / `< 0.72` `drop_fall` — `PROPOSED`):* Clear numeric cutoff; `Fast Worm` takes `0` fall dmg, standard worms take `18` fall dmg.
  - *Option B (`progress01 >= 0.50` Symmetric Split):* Halfway point decides hop vs. fall.
- **Pros and cons:** Option A makes collapsing a bridge feel reliably rewarding (`72%` of bridge walkers drop into Main Ground traps/fall damage rather than sneaking across); Option B feels less forgiving for timing Air Strikes.
- **Recommended option:** **Option A (`0.72` threshold, `PROPOSED`)**.
- **Consequences:** Deterministic behavior covered by `destruction_integrity.test.ts` (`T4-03`).
- **Dependencies:** `T2-01`, `T4-03`.
- **User approval required:** **Yes** (or delegated to Phase 4/7 playtest verification).
- **Current status:** `OPEN — PROPOSED`

---

### `OD-07`: Enemy Movement Between Route Nodes & Crater Clamping
- **Decision ID:** `OD-07`
- **Topic:** How enemies reconcile logical `RouteGraph` polylines with cosmetic `SideTerrain` crater carving (`implementation_plan_v2.md` Section 8 & 9)
- **Current situation:** Currently in side view (`simulation.ts` L1381–1388), enemies step `e.x += dx` and snap `e.y = sideTerrain.getSurfaceY(e.x)`, meaning deep craters could create vertical cliffs or trap enemies.
- **Why it matters:** Explosions (`Mortar`, `Air Strike`) must look impactful on terrain without ever causing pathfinding stalls or soft-locks.
- **Available options:**
  - *Option A (Graph-First Interpolation + Clamped Terrain Sampling — `PROPOSED`):* Enemy `(x, y)` tracks logical `RouteEdge` polylines; surface routes sample `SideTerrain.getSurfaceY(x)` clamped strictly within `[edgeY - 10, edgeY + 14]` (`±14px` lane crater limit + `20%` mud slow in cratered cells); underground routes follow cavern floor unaffected by surface blasts.
  - *Option B (Pure Graph Lines Only):* Ignore `SideTerrain` height completely; worms float across craters.
- **Pros and cons:** Option A delivers authentic *Worms* tactile crater interaction (`dip + mud slow`) with mathematical zero-stuck guarantees; Option B looks stiffer visually when bombs blast directly beneath marching worms.
- **Recommended option:** **Option A (Clamped Surface Sampling, `PROPOSED`)**.
- **Consequences:** Requires `SideTerrain.carveCrater()` lane-clamp guard (`T4-04`) and clamped Y lookup in `stepEnemies()` (`T2-02`).
- **Dependencies:** `T2-02`, `T4-04`.
- **User approval required:** **Recommended confirmation** (Engineering design choice).
- **Current status:** `OPEN — PROPOSED`

---

### `OD-08`: Multiplayer Authority Model (`1P Offline` vs. `Server-Authoritative`)
- **Decision ID:** `OD-08`
- **Topic:** Whether MVP 1.0 multiplayer uses client-deterministic command relay or full server-authoritative simulation (`implementation_plan_v2.md` Section 24)
- **Current situation:** Inspected `server.ts` (L1–361) only relays `NetCommand` events via WebRTC/SSE and does **not** import or execute `GameSimulation` (contrary to stale claims in `MULTIPLAYER_ARCHITECTURE.md`).
- **Why it matters:** Rewriting `server.ts` to run authoritative 60Hz `GameSimulation` rooms would delay MVP 1.0 significantly and violates the locked priority: *"Single-player stability first; multiplayer must not destabilize single-player."*
- **Available options:**
  - *Option A (Deterministic Client Simulation + Command Relay in MVP, Authoritative Server Deferred to V1.1 — `PROPOSED` / `APPROVED` policy aligned):* Keep 1P 100% client-side offline; preserve Express/WebRTC command relay for optional 2P co-op.
  - *Option B (Full Server-Authoritative Simulation in MVP 1.0):* Run headless `GameSimulation` instances inside `server.ts` immediately.
- **Pros and cons:** Option A delivers stable MVP 1.0 on schedule with deterministic parity tests (`T7-04`); Option B adds server memory/tick scaling complexity before single-player Green Valley is even finished.
- **Recommended option:** **Option A (Client-Deterministic Relay in MVP, Server Authority in V1.1)**.
- **Consequences:** Competitive leaderboards/anti-cheat stay out of MVP 1.0 (`T7-03`, `T7-04`).
- **Dependencies:** `T7-03`, `T7-04`.
- **User approval required:** **Confirm MVP Deferral** of server authority to V1.1.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-09`: Multiplayer Synchronization Strategy (`NetCommand` + Seed)
- **Decision ID:** `OD-09`
- **Topic:** Synchronization protocol for 2P Co-op in MVP 1.0 (`implementation_plan_v2.md` Section 24)
- **Current situation:** `MultiplayerClient` (`multiplayerClient.ts`) uses WebRTC DataChannel with Express SSE fallback (`POST /api/rooms/:code/command`), plus `cmdId` deduplication (`server.ts` L312–323), without sharing a deterministic PRNG seed or V2 command types.
- **Why it matters:** Without shared deterministic seeds and V2 command types (`REPAIR_STRUCTURE`, `REPAIR_CITADEL`, `SET_TARGETING`), P1 and P2 simulations diverge immediately on wave/structure/targeting changes.
- **Available options:**
  - *Option A (Shared Room `rngSeed` + Extended V2 `NetCommand` Relay — `PROPOSED`):* Generate room `rngSeed` on server room creation, extend `NetCommand` union for V2 actions, and test deterministic state hash parity (`T7-04`).
  - *Option B (Periodic Full-State Broadcast at 5–10Hz):* Stream full enemy/projectile snapshots continuously over WebRTC.
- **Pros and cons:** Option A uses tiny bandwidth (`< 1 KB/s`), works smoothly even over SSE fallback, and requires zero enemy-array interpolation; Option B is bandwidth-heavy and prone to mobile jitter.
- **Recommended option:** **Option A (Shared `rngSeed` + V2 `NetCommand` Relay, `PROPOSED`)**.
- **Consequences:** All V2 simulation paths must remain 100% deterministic (zero `Math.random()` inside `src/game/rules/`).
- **Dependencies:** `T7-03`, `T7-04`.
- **User approval required:** **Confirm MVP Scope**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-10`: Multiplayer Reconnection & Live Mid-Match State Recovery
- **Decision ID:** `OD-10`
- **Topic:** Recovering dropped 2P clients mid-wave via `SaveSnapshot` (`implementation_plan_v2.md` Section 24)
- **Current situation:** `server.ts` L320–323 stores at most `300` raw `NetCommand` items in memory and sends zero `SaveSnapshot` state to late/reconnecting peers. (`MULTIPLAYER_ARCHITECTURE.md` L22 inaccurately implied snapshot recovery existed.)
- **Why it matters:** A mobile browser tab backgrounding mid-match drops SSE/WebRTC connections; without snapshot recovery, mid-match rejoin after >300 commands cannot rebuild exact state.
- **Available options:**
  - *Option A (Defer Mid-Wave Live Snapshot Reconnect to V1.1 — `PROPOSED`):* For MVP 1.0, support clean between-match room rejoin and short command-history replay (`<= 300` commands), deferring full host/server `SaveSnapshot` state transfer to V1.1.
  - *Option B (Implement Host Snapshot Sync in MVP 1.0):* Serialize `SAVE_VERSION = 2` snapshots from P1 through `server.ts` on peer reconnect.
- **Pros and cons:** Option A avoids complex mid-tick projectile/animation desync edge cases during MVP; Option B improves flaky mobile tunnel resilience at the cost of Phase 7 scope creep.
- **Recommended option:** **Option A (Defer live mid-wave snapshot recovery to V1.1, `PROPOSED`)**.
- **Consequences:** Reconnecting mid-wave after >300 commands shows a clear "Match moved out of sync — start new co-op session" notice instead of silent corruption.
- **Dependencies:** `OD-08`, `T7-03`.
- **User approval required:** **Confirm Deferral to V1.1**.
- **Current status:** `OPEN — DEFERRED_TO_V1.1`

---

### `OD-11`: Server Validation of Incoming Multiplayer Commands
- **Decision ID:** `OD-11`
- **Topic:** Depth of server-side validation on `POST /api/rooms/:code/command` (`implementation_plan_v2.md` Section 24)
- **Current situation:** `server.ts` L290–315 validates incoming command payloads (`cmdId` string `1..64` chars, `type` in `VALID_CMD_TYPES`), stamps `player` (`1 | 2`), and deduplicates `cmdId`, while `POST /api/rooms` (`server.ts` L106–109) checks `body.levelId` against an outdated `VALID_LEVELS` `Set` (`'sunken_terraces'`, `'canyon_cross_section'`, `'frostfang_ridge'` at L11) and silently falls back to `'sunken_terraces'` (HTTP `201`) whenever an unrecognized `levelId` such as `'green_valley'` is requested.
- **Why it matters:** Because `POST /api/rooms` silently substitutes `'sunken_terraces'` instead of returning an error, requesting a `green_valley` room creates a 2P room configured for the wrong legacy isometric map, while full economy/balance cheat prevention is impossible without running `GameSimulation` on the server.
- **Available options:**
  - *Option A (Schema + Level + Player-Stamp Validation in MVP; Full Gameplay Validation in V1.1 — `PROPOSED`):* Update `VALID_LEVELS` to include `green_valley` (and optionally return HTTP `400` on unknown `levelId` instead of silently defaulting to `'sunken_terraces'`), enforce strict TypeScript payload schema checks (finite numbers, allowed command enum, `player` spoofing prevention), and leave Scrap/CD anti-cheat for V1.1 server authority (`OD-08`).
  - *Option B (Full Server Economy Validation in MVP):* Duplicate `canBuildTowerAt` / economy checks inside `server.ts`.
- **Pros and cons:** Option A stops malformed payloads and unblocks `green_valley` co-op cleanly without duplicating simulation rules across client and server; Option B risks drift between client rules and duplicate server checks.
- **Recommended option:** **Option A (Schema + `green_valley` Whitelist in MVP, `PROPOSED`)**.
- **Consequences:** Fast, low-risk Phase 7 update in `server.ts` (`T7-03`) ensuring `green_valley` rooms preserve `levelId: 'green_valley'` instead of silently falling back to `'sunken_terraces'`.
- **Dependencies:** `OD-08`, `T7-03`.
- **User approval required:** **Confirm MVP Scope**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-12`: Mobile Performance Targets & Rendering Optimization Budget
- **Decision ID:** `OD-12`
- **Topic:** Frame-time targets and offscreen rendering caching budget (`implementation_plan_v2.md` Section 28)
- **Current situation:** `PERFORMANCE_BUDGET.md` sets desktop `60 FPS` (`16.67ms`) and mobile `30–60 FPS`, and `BattleScene.ts` already uses `16×16` dirty-chunk redraws and a `96`-item particle pool, though physical mobile FPS is `UNKNOWN` (`NOT_RUN`).
- **Why it matters:** Adding 8 parallax layers, articulated worm segments, and Lv.1–3 towers in Phase 5 can overload mobile fill-rate/draw calls if targets and caching rules aren't enforced.
- **Available options:**
  - *Option A (60 FPS Desktop / 30 FPS Mobile Floor + Offscreen Layer Caching — `PROPOSED`):* Target `<= 16.67ms` avg frame time on Desktop (`1280×720`) and `<= 33.3ms` (`30 FPS` floor, `60 FPS` stretch) on mobile landscape (`844×390`), caching static sky/hills/cutaway layers to offscreen textures (`T5-01`) and capping active particle/rig allocations (`T8-03`).
  - *Option B (Strict 60 FPS Mandatory on All Budget Phones):* Strip parallax/segment details dynamically to chase 60 FPS on low-end devices.
- **Pros and cons:** Option A ensures crisp cartoon quality across mid-range mobile devices while guaranteeing playable smoothness; Option B may strip visual personality prematurely.
- **Recommended option:** **Option A (30 FPS Mobile Floor / 60 FPS Stretch + Offscreen Caching, `PROPOSED`)**.
- **Consequences:** `T8-03` must profile Wave 5 Boss + Air Strike under CPU throttling before RC sign-off.
- **Dependencies:** `T5-01`, `T5-02`, `T8-03`.
- **User approval required:** **Recommended confirmation**.
- **Current status:** `OPEN — PROPOSED`

---

### `OD-13`: Legacy Isometric Levels (`IsometricTerrain.ts` & Old Maps) Handling
- **Decision ID:** `OD-13`
- **Topic:** Whether to delete or archive `IsometricTerrain.ts` and `sunken_terraces` / `frostfang_ridge` (`V2_REVISION_AUDIT.md` Section 1.3 & 6)
- **Current situation:** `IsometricTerrain.ts`, `BattleScene.drawIsometricWorld()`, and `levels.ts` default to isometric `sunken_terraces`, directly violating the locked V2 decision prohibiting isometric perspective in primary gameplay.
- **Why it matters:** Leaving isometric toggleable in primary menus confuses players and duplicates rendering QA; deleting it too early breaks existing V1 unit tests (`simulation.test.ts` #2, #3, #8) before V2 replacements pass.
- **Available options:**
  - *Option A (Retire from UI/Default Boot Immediately; Archive Module — Recommended):* Remove isometric maps from `TitleScreen`, `LevelSelect`, `GameHud`, and default boot so MVP 1.0 is 100% 2D Side View, while isolating/archiving `IsometricTerrain.ts` until future side-view worlds replace old tests cleanly.
  - *Option B (Hard Delete Immediately):* Delete `IsometricTerrain.ts` and `drawIsometricWorld()` in Phase 1 and rewrite all V1 iso tests simultaneously.
- **Pros and cons:** Option A removes isometric completely from user view while keeping test continuity during Phases 1–2; Option B shrinks bundle size slightly (~250 lines) right away at higher Phase 1 churn risk.
- **Recommended option:** **Option A (Archive & Remove from Primary Gameplay/UI)**.
- **Consequences:** Zero isometric perspective exposed anywhere in playable MVP 1.0 UI/camera (`T1-03`).
- **Dependencies:** `T1-03`, `T6-02`.
- **User approval required:** **Yes** (Owner choice: Archive vs. Hard Delete).
- **Current status:** `OPEN — REQUIRES_APPROVAL`

---

### `OD-14`: Secondary Artillery Weapons & Upgrade Workshop Meta-Progression Model
- **Decision ID:** `OD-14`
- **Topic:** Active MVP availability of `Bazooka`/`Cluster`/`Mole Drill` + whether `Workshop` is a Field Manual or RPG meta-upgrade shop (`implementation_plan_v2.md` Section 15 & 20)
- **Current situation:** `weapons.ts` already implements `bazooka_shell`, `cluster_bomb`, `mole_drill`, and `air_strike` (`EXISTING`), whereas the V2 Master Brief specifies `Air Strike` as the signature MVP ability and requests an `Upgrade Workshop` screen (`T6-02`). Meanwhile `ASSET_PROVENANCE.md` also notes existing `.jpg` assets need commercial clearance before commercial release.
- **Why it matters:** Keeping 4 active weapons in the Bottom Dock adds 3 extra buttons (threatening the `>= 70%` clear-view mobile HUD) and alters Scrap/wave balancing; similarly, permanent RPG stat upgrades alter Phase 7 balance curves.
- **Available options:**
  - *Option A (Air Strike Only Active in Green Valley MVP + Workshop as Interactive Field Manual / Cosmetic Star Unlocks — Recommended):* Keep `Air Strike` as the sole active ability in MVP `Green Valley`, keep `Bazooka`/`Cluster`/`Mole Drill` in `weapons.ts` for World 2 / Workshop unlocks, and make `Upgrade Workshop` an interactive stat/lore viewer + difficulty/crest unlock panel (zero RPG stat inflation).
  - *Option B (Keep All 4 Weapons Active + RPG Star Meta-Perks):* Expose all 4 weapons in Wave 1 dock and let Victory Stars permanently boost tower stats.
- **Pros and cons:** Option A guarantees clean mobile HUD (`<= 86px` dock), focused Tower Defense strategy, and deterministic Phase 7 balance; Option B preserves existing *Worms* artillery variety from Wave 1 at the cost of HUD density and meta-balance complexity.
- **Recommended option:** **Option A (Focused `Air Strike` + Interactive Field Manual Workshop)** *(note: Owner must also review the 4 `.jpg` assets in `ASSET_PROVENANCE.md` before commercial launch)*.
- **Consequences:** Determines Bottom Dock `Abilities` tab card count (`T6-03`) and `WorkshopModal.tsx` logic (`T6-02`).
- **Dependencies:** `T3-04`, `T6-02`, `T6-03`, `T7-01`.
- **User approval required:** **Yes** (Core product scope decision).
- **Current status:** `OPEN — REQUIRES_APPROVAL`

---

### `OD-15`: Portrait Mobile Orientation Policy
- **Decision ID:** `OD-15`
- **Topic:** Mobile portrait (`390×844`) support scope (`implementation_plan_v2.md` Section 21)
- **Current situation:** Existing `Phaser.Scale.FIT` scales the `1280×720` canvas cleanly in landscape, but in portrait orientation the wide 3-tier cross-section shrinks heavily above React controls.
- **Why it matters:** Supporting a full custom portrait vertical layout doubles Phase 6 UI engineering and Playwright QA effort.
- **Available options:**
  - *Option A (Landscape-First + Dismissible Rotate Guidance Banner — Recommended):* Optimize MVP 1.0 for landscape mobile (`844×390`, `915×412`) and display a polite, dismissible *"Rotate device to landscape for best battlefield view"* banner in portrait while keeping scaled controls usable.
  - *Option B (Full Portrait Split-Screen Redesign in MVP 1.0):* Build a dedicated portrait stacked HUD/zoom layout now.
- **Pros and cons:** Option A safeguards `>= 70%` battlefield readability and on-time MVP delivery; Option B supports one-handed vertical play at high Phase 6 cost.
- **Recommended option:** **Option A (Landscape-First + Dismissible Rotate Banner)**.
- **Consequences:** Full portrait optimization is formally deferred beyond MVP 1.0 (`T6-03`, `T8-02`).
- **Dependencies:** `T6-03`, `T8-02`.
- **User approval required:** **Yes**.
- **Current status:** `OPEN — REQUIRES_APPROVAL`
