# Burrow Bastion: Worms Tower Defense — Implementation Plan V2

**Document Role:** Authoritative V2 Design, Architecture, QA & Execution Specification  
**Project Target:** `Burrow Bastion: Worms Tower Defense` — **Green Valley (MVP 1.0)**  
**Numerical Status Legend (Mandatory):**
- `APPROVED`: Explicitly locked by the Product Owner / Master Brief.
- `EXISTING`: Verified in current repository source code (may be replaced or refactored for V2).
- `PROPOSED`: Suggested provisional value for V2 pending Phase 7 simulation & Owner approval.
- `UNKNOWN`: Not yet established by execution evidence.

---

## 1. Executive Summary

This document defines the complete V2 engineering and design specification for **Burrow Bastion: Worms Tower Defense**, transitioning the existing vertical slice (`v0.2.0` hybrid Isometric + 1-lane Side-View prototype) into a polished, mobile-first landscape **2D Side-View Multi-Route Tower Defense** game centered on **Green Valley**. The plan preserves working pure-TypeScript simulation, chunked `SideTerrain` RLE persistence, Web Audio synthesis, and Express/WebRTC command-relay foundations while introducing a formal multi-route `RouteGraph`, independent `DestructibleStructure` entities, 3-level tower progression, Rocket Launcher, Underground Worm + Boss waves, articulated 6-state cartoon animations, and a streamlined mobile-first HUD.

---

## 2. Product Vision

Deliver a vibrant, humorous, Worms-inspired 2D side-view strategy-action experience where every match plays out on a single legible cross-sectional battlefield: enemies storm from elevated ridges, valley roads, and subterranean tunnels toward one Central Citadel, while players build on natural defensive pads, upgrade specialized turrets, call in Air Strikes, and manage destructible bridges and barricades without losing route readability.

---

## 3. Game Identity

- **Project / Title:** `Worms Tower Defense` / `Burrow Bastion: Worms Tower Defense` (`APPROVED` — `metadata.json` L2, `index.html` L6).
- **Visual Personality:** Playful cartoon style with bold `#1C1917` ink outlines (`EXISTING` — `ART_BIBLE.md` L18, `BattleScene.ts` L860), exaggerated reactions, bright valley colors, and expressive worm defenders/invaders (`APPROVED`).
- **IP Boundary:** 100% original characters (`Commander Bristle`, `Sapper Pip`, original enemy worm classes), maps, audio, and UI—zero copied copyrighted *Worms* assets, logos, or sounds (`APPROVED`).

---

## 4. Core Gameplay Loop

1. **Scout Pre-Wave Threats:** Inspect glowing portal badges showing upcoming enemy counts and routes (`Upper Ridge`, `Main Ground`, `Underground`).
2. **Build & Repair (`Prep` / Active Play):** Spend `Scrap` to place towers on designated non-grid defensive pads, upgrade towers (`Lv.1 → Lv.2 → Lv.3`), configure targeting priority, or repair damaged bridges/barricades/Citadel between waves.
3. **Defend Across Three Tiers:** Towers automatically engage enemies honoring elevation, line-of-sight (LOS), and underground rules; players trigger `Air Strike` at high-value chokes (and optional tactical tools if enabled via `OD-14`).
4. **React to Destruction:** Cosmetic craters scuff the terrain without breaking routes, while collapsed bridges or broken barricades trigger deterministic rerouting or Citadel pressure.
5. **Earn & Advance:** Defeat all **5 Waves** including the Wave 5 Boss while protecting the Central Citadel (`Citadel HP > 0`) to win and earn Victory Stars.

---

## 5. Approved Design Decisions

All items below are `APPROVED` constraints and must not be silently altered:
- **Primary Perspective:** `2D Side View` only for primary MVP 1.0 gameplay; isometric perspective retired from primary gameplay (`APPROVED`).
- **Camera:** Default `Full Battlefield View` (`1280 × 720` logical reference canvas) with no mandatory scrolling during normal gameplay, plus optional zoom and reliable reset-to-full-view (`APPROVED`).
- **Battlefield Structure:** One **Central Citadel**, **3 main route categories** (`Upper Ridge`, `Main Ground`, `Underground`), **6 possible enemy entry points**, **10 natural non-grid tower build pads**, destructible terrain, and strict separation between cosmetic craters and HP-bearing structures (`APPROVED`).
- **MVP Tower Roster:** `Machine Gun`, `Mortar`, `Rocket Launcher`, `Tesla` — **3 upgrade levels per tower** (`APPROVED`).
- **MVP Enemy Roster:** `Basic`, `Fast`, `Armored`, `Underground`, plus final-wave `Boss`, each with **6 animation states** (`APPROVED`).
- **Signature Tactical Ability:** `Air Strike` (`APPROVED`).
- **Initial Campaign Scope:** `Green Valley`, **5 initial waves** (`APPROVED`).
- **Technology Stack:** Phaser `4.2.1` + React `19.0.1` + TypeScript `7.0.2` + Vite `8.3.0` + Express `4.21.2` (`EXISTING` & `APPROVED`).
- **Priorities:** Single-player stability first; multiplayer must not destabilize single-player; pure simulation separated from rendering/UI (`APPROVED`).

---

## 6. Battlefield Geometry and Coordinates

All world coordinates use a logical `1280 × 720` (`APPROVED`) coordinate frame (`WORLD_WIDTH = 1280`, `WORLD_HEIGHT = 720`, `EXISTING` in `src/game/rules/simulation.ts` L29–30).

- **Viewport Safety Bands (`PROPOSED`):**
  - Top HUD Strip: `y = 0..48` (`48px` / `6.7%` height).
  - Unobstructed Battlefield Band: `y = 48..634` (`586px` / `81.4%` height — exceeds `>= 70%` target).
  - Bottom Contextual Dock: `y = 634..720` (`86px` / `11.9%` height).
- **Central Citadel (`PROPOSED`):** Horizontal center `x = 640`, surface gate span `x = 592..688`, ground surface `y = 418`, parapet peak `y = 308`, underground breach vault `x = 616..664, y = 490..575`.
- **Route Tier Elevations (`PROPOSED`):**
  - `Upper Ridge (Route A)`: Left crest `x = 36..440, y = 185..235` (chasm `x = 265..345`); Right crest `x = 840..1244, y = 195..245` (chasm `x = 935..1015`).
  - `Main Ground (Route B)`: Valley floor `y = 412..422` across `x = 36..592` (Left) and `x = 688..1244` (Right).
  - `Underground Cutaway (Route C)`: Subterranean cavern band `y = 515..612` (tunnel floor `y = 575`), ascending inner shafts at `x = 555` (Left) and `x = 725` (Right) climbing up to `y = 490`.
- **Six Potential Entry Points (`PROPOSED`):**
  - `entry_left_upper`: `(36, 195)`
  - `entry_right_upper`: `(1244, 205)`
  - `entry_left_main`: `(36, 416)`
  - `entry_right_main`: `(1244, 416)`
  - `entry_left_under`: `(36, 575)`
  - `entry_right_under`: `(1244, 575)`
- **Symmetry vs. Intentional Asymmetry (`PROPOSED`):** Left and right flanks share balanced 3-tier legibility at full-battlefield zoom while staggering bridge widths, drop-ramp proximity (`x = 845` drops closer to Citadel on the right), and underground bulkhead positions (`x = 430` left vs. `x = 995` right) so waves create distinct timing puzzles.

---

## 7. Route Architecture

Navigation is driven by a directed `RouteGraph` decoupled from pixel craters (`PLANNED` in `src/game/rules/routeGraph.ts`):
- **Node Types (`PROPOSED`):** `entry`, `waypoint`, `branch`, `merge`, `conditional`, `destination`.
- **Edge Attributes (`PROPOSED`):** `id`, `from`, `to`, `layer` (`upper_ridge | main_ground | underground | transition`), `traversalMode` (`walk | jump_gap | climb_ramp | burrow_tunnel | drop_fall`), `requiredStructureId?`, `blockingStructureId?`, `fallbackEdgeId?`, `isEmergencyFallback: boolean`.
- **Green Valley Topology:**
  - **Left & Right Upper Ridge (`Route A`):** `entry_*_upper` → Ridge Crest → *Conditional Bridge Edge* (`bridge_left_upper` / `bridge_right_upper`) → Descent Ramp → `merge_*_approach` → Central Citadel Surface Gate (`dest_citadel_left` / `dest_citadel_right`).
  - **Left & Right Main Ground (`Route B`):** `entry_*_main` → Valley Floor → *Conditional Barricade Edge* (`bar_left_main` / `bar_right_main`) → `merge_*_approach` → Central Citadel Surface Gate.
  - **Left & Right Underground (`Route C`):** `entry_*_under` → Deep Cavern Corridor → *Conditional Bulkhead Edge* (`bulk_left_under` / `bulk_right_under`) → Ascending Shaft → `dest_citadel_undercroft`.

---

## 8. Enemy Navigation

- **Deterministic Route Selection (`PROPOSED`):** Each wave spawn group declares `entryId` and optional `branchPolicy`. At `branch` nodes, choices are resolved deterministically using `(spawnIndex + waveNumber) % weights`—zero `Math.random()` in navigation.
- **Node-to-Node Movement (`PROPOSED`, open nuance in `OD-07`):** Enemies interpolate along ordered edge polylines at `def.speed * (1 - slowFactor)`, sampling `SideTerrain.getSurfaceY()` strictly within `[edgeY - 10, edgeY + 14]` on surface routes so cosmetic craters create small visual dips and `20%` mud-slow without derailing graph progression; underground enemies follow cavern floor coordinates unaffected by surface craters.
- **Blocked Barrier Behavior (`PROPOSED`):** When reaching an edge with an intact `blockingStructureId` (`barricade` or `tunnel_barrier`), enemy halts at `stopOffsetX`, transitions to `attacking` animation state, deals `structureDps`, and resumes marching once `structure.hp === 0`.
- **Bridge Collapse & Reroute (`PROPOSED`, open decision `OD-06`):** When `requiredStructureId` collapses:
  - Enemies on that edge with `progress01 >= 0.72` (provisional threshold) hop forward onto the destination node (`0.25s` stagger).
  - Enemies with `progress01 < 0.72` enter deterministic `drop_fall` (`gravity = 420 px/s²`, `18` fall damage for standard worms, `0` for `Fast Worm`), landing directly onto the underlying `Main Ground` edge below `x` and continuing via `fallbackEdgeId`.
- **Safety Guarantees (`PROPOSED`):** Every `entry` maintains >=1 indestructible emergency path to a `destination`; `RouteIntegrityResolver` processes collapses in sorted structure-ID order per tick and tracks per-enemy `visitedNodeIds` during reroutes to prevent infinite loops, mid-air freezes, or teleportation.

---

## 9. Terrain Destruction

Terrain modification is strictly split into four layers (`APPROVED` core rule):
1. **Cosmetic Surface Layer (`EXISTING` base in `SideTerrain.ts`, `PROPOSED` lane clamp):** `SideTerrain` (`160 × 90` `Uint8Array`, `8px` cells, `16 × 16` dirty chunks) carves visual craters into topsoil/subsoil. Walking-lane cell depths are clamped (`±14px` max dip, `PROPOSED`) so cosmetic craters never sever route connectivity.
2. **Independent `DestructibleStructure` Entities (`PLANNED` in `structures.ts`):**

| Structure ID | Type | Location `(x, y)` | Max HP (`PROPOSED`) | Damage Stages | Rebuild Cost (`PROPOSED`) | Collapse Behavior (`PROPOSED`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `bridge_left_upper` | `bridge` | `(305, 208)` | `180` | `intact/cracked/critical/collapsed` | `45 Scrap` (between waves) | Triggers `drop_fall` fallback to Main Ground Left |
| `bridge_right_upper` | `bridge` | `(975, 218)` | `180` | Same | `45 Scrap` (between waves) | Triggers `drop_fall` fallback to Main Ground Right |
| `bar_left_main` | `barricade` | `(460, 416)` | `260` | Same | `40 Scrap` (between waves) | Opens Main Ground Left edge |
| `bar_right_main` | `barricade` | `(820, 416)` | `260` | Same | `40 Scrap` (between waves) | Opens Main Ground Right edge |
| `bulk_left_under` | `tunnel_barrier` | `(430, 575)` | `220` | Same | `35 Scrap` (between waves) | Opens Underground Left edge |
| `bulk_right_under` | `tunnel_barrier` | `(995, 575)` | `220` | Same | `35 Scrap` (between waves) | Opens Underground Right edge |
| `struct_deck_left` | `tower_deck` | `(410, 286)` | `240` | Same | `55 Scrap` (between waves) | Salvages `pad_il_1` tower (`OD-03`/`OD-04`) |
| `struct_deck_right` | `tower_deck` | `(870, 286)` | `240` | Same | `55 Scrap` (between waves) | Salvages `pad_ir_1` tower (`OD-03`/`OD-04`) |

3. **Underground Cutaway Layer (`PLANNED`):** Permanent lit cross-section corridor (`y = 515..612`) ensuring Underground Worms and Underground Alcove towers remain readable.
4. **Navigation Graph Layer (`PLANNED`):** Updates edges **only** when a `DestructibleStructure` reaches `collapsed` (`hp <= 0`).

---

## 10. Tower Placement

- **Non-Grid Defensive Pads (`APPROVED`):** Towers may **only** be built on the **10** explicit `BuildPadDef` anchors—no exposed square grid (`APPROVED`).
- **Placement Flow (`PROPOSED`):** Tap Tower Card in Bottom Dock → Valid compatible pads highlight with warm green/amber halos (incompatible/occupied pads dim) → Tap Pad to display exact **Range Ring + Covered Routes** preview → Tap Confirm (`✓`) or tap pad a second time to construct.
- **Validation (`PLANNED`):** `canBuildTowerAt()` checks: (1) pad exists & unoccupied, (2) pad supporting structure is not `collapsed`, (3) tower matches pad's `allowedElevationTiers` / `requiresOpenSky`, and (4) player has sufficient `Scrap` (and `AP` in tactical co-op).

---

## 11. Build-Pad Specifications (`PROPOSED` Coordinates & Rules)

| Pad ID | Zone Tier | `(x, y)` | Elevation Tier | Supporting Surface | Compatible Towers | Tactical Note |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `pad_ul_1` | Upper Ridge Left | `(215, 185)` | `high_ridge` | Solid stone | MG, Mortar, Rocket, Tesla | Commands Left Ridge & long arcs to Main Left |
| `pad_ur_1` | Upper Ridge Right | `(1065, 195)` | `high_ridge` | Solid stone | MG, Mortar, Rocket, Tesla | Commands Right Ridge & outer Main Right |
| `pad_il_1` | Overlook Deck Left | `(410, 278)` | `elevated_deck` | `struct_deck_left` (collapsible) | MG, Mortar, Rocket, Tesla | Covers Ridge descent + Main Left; high-value collapsible perch |
| `pad_ir_1` | Overlook Deck Right | `(870, 282)` | `elevated_deck` | `struct_deck_right` (collapsible) | MG, Mortar, Rocket, Tesla | Covers Ridge descent + Main Right |
| `pad_ml_1` | Main Ground Left Outer | `(260, 412)` | `main_ground` | Solid terrace | MG, Mortar, Rocket, Tesla | Early suppression ahead of Left Barricade |
| `pad_ml_2` | Main Ground Left Inner | `(505, 418)` | `main_ground` | Citadel plinth | MG, Mortar, Rocket, Tesla | Guards Left merge & ascending shaft exit |
| `pad_mr_1` | Main Ground Right Outer | `(1020, 412)` | `main_ground` | Solid terrace | MG, Mortar, Rocket, Tesla | Early suppression ahead of Right Barricade |
| `pad_mr_2` | Main Ground Right Inner | `(775, 418)` | `main_ground` | Citadel plinth | MG, Mortar, Rocket, Tesla | Guards Right merge & ascending shaft exit |
| `pad_ug_1` | Underground Left Alcove | `(340, 575)` | `underground` | Cavern shelf | **MG, Tesla ONLY** (`OD-05`) | Mortar/Rocket blocked by low cavern ceiling |
| `pad_ug_2` | Underground Right Alcove | `(905, 575)` | `underground` | Cavern shelf | **MG, Tesla ONLY** (`OD-05`) | Mortar/Rocket blocked by low cavern ceiling |

---

## 12. Tower Combat and Upgrades

*(Current codebase `src/game/data/towers.ts` has `acorn_gatling`, `mortar_lobber`, `frost_spire`, `tesla_arc` at Lv.1–Lv.2 only `EXISTING`; V2 replaces `frost_spire` in MVP active roster with `rocket_launcher` and expands all 4 to 3 levels `APPROVED`. `frost_spire` stays archived for future worlds.)*

All numerical tower stats below are **`PROPOSED`** pending Phase 7 simulation:

| Tower | Level | Cost / Upgrade | Damage | Fire Rate (/s) | Range (px) | Speed (px/s) | Splash (px) | Armor Pierce | Special Effect |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Machine Gun** | `Lv.1` | `60` | `14` | `3.2` | `185` | `620` | `0` | `0.15` | Rapid kinetic tracer; requires direct LOS |
| **Machine Gun** | `Lv.2` | `+65` | `19` | `4.2` | `210` | `680` | `0` | `0.30` | Twin rotary barrels |
| **Machine Gun** | `Lv.3` | `+95` | `27` | `5.3` | `240` | `740` | `0` | `0.55` | Tri-barrel; every 4th shot deals `1.4x` crit |
| **Mortar** | `Lv.1` | `95` | `48` | `0.58` | `275` *(min 55)* | `280` | `64` | `0.45` | High-arc shell; `45` knockback + cosmetic crater |
| **Mortar** | `Lv.2` | `+85` | `72` | `0.68` | `310` *(min 50)* | `300` | `82` | `0.60` | Wider blast radius |
| **Mortar** | `Lv.3` | `+125` | `104` | `0.80` | `345` *(min 45)* | `320` | `100` | `0.75` | Applies `2.0s` scorch (`25%` slow) in core |
| **Rocket Launcher** | `Lv.1` | `110` | `58` | `0.56` | `265` | `390` | `42` | `0.70` | Guided anti-armor missile |
| **Rocket Launcher** | `Lv.2` | `+95` | `86` | `0.66` | `300` | `430` | `54` | `0.85` | Quad-pod launcher |
| **Rocket Launcher** | `Lv.3` | `+135` | `72 × 2` | `0.72` | `335` | `470` | `66` | `0.95` | Twin-salvo Patriot battery |
| **Tesla** | `Lv.1` | `105` | `28` | `1.05` | `175` | Instant | `0` *(125 hop)* | `0.80` | 2-target chain; `0.30` slow for `0.6s`; soil-piercing |
| **Tesla** | `Lv.2` | `+90` | `40` | `1.22` | `200` | Instant | `0` *(135 hop)* | `0.90` | 3-target chain + `-20%` armor shred (`1.5s`) |
| **Tesla** | `Lv.3` | `+130` | `56` | `1.42` | `230` | Instant | `0` *(145 hop)* | `1.00` | 4-target chain + `0.35s` micro-stun |

- **Targeting Priorities (`PROPOSED`):** `first` (min remaining graph distance to Citadel, `EXISTING` partially), `strongest` (max HP, `EXISTING`), `closest` (min Euclidean distance, `EXISTING`), `last` (max remaining graph distance, `PLANNED`).
- **Elevation & LOS Rules (`PROPOSED`):**
  - Surface/Ridge towers cannot hit deep Underground enemies (`y > 495 && inUndergroundTunnel`), except **Tesla** (`penetratesSoil: true`).
  - Surface **Machine Gun** raycasts `SideTerrain` solid cells (`> 24px` solid earth blocks shot).
  - **Mortar** and **Rocket** require open sky (`requiresOpenSky: true`), clearing terrain bumps cleanly on high arcs.
  - Underground-placed **Machine Gun** targets Route C cavern enemies along corridor LOS.

---

## 13. Enemy Types and Behaviors

*(Current `enemies.ts` defines `skitter_mite`, `ironback_grub`, `buzzer_wasp`, `brood_queen` `EXISTING`; V2 introduces the 5 MVP worm archetypes `APPROVED` with `PROPOSED` provisional stats below):*

| Enemy ID | Name | Route Affinity | HP (`PROPOSED`) | Speed (`PROPOSED`) | Armor (`PROPOSED`) | Bounty (`PROPOSED`) | Citadel Dmg (`PROPOSED`) | Structure DPS (`PROPOSED`) | Role & Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `basic_worm` | Basic Worm | Main Ground (`B`), Ridge (`A`) | `65` | `60` | `2` | `12` | `1` | `24` | Standard infantry; bites barriers & Citadel |
| `fast_worm` | Fast Worm | Upper Ridge (`A`) | `45` | `96` | `0` | `15` | `1` | `16` | Agile hopper; survives collapsed bridge drop (`0` fall dmg) |
| `armored_worm` | Armored Worm | Main Ground (`B`) | `215` | `38` | `14` | `30` | `2` | `48` | Heavy carapace; high barrier DPS; counters low-pierce MG |
| `underground_worm` | Underground Worm | Underground (`C`) | `95` | `54` | `5` | `20` | `2` | `34` | Tunnels Route C bypassing Mortar/MG surface arcs until shaft climb |
| `dread_worm_titan` | Dread Worm Titan (Boss) | Main Ground (`B` Left) | `780` | `28` | `16` | `150` | `5` | `90` | Wave 5 Boss; every `8.0s` triggers `special_ability` (spawns `2× Fast Worm` + barrier tremor) |

---

## 14. Animation States

Every MVP enemy implements a deterministic `EnemyAnimState` (`APPROVED` 6 states):
1. `idle`: Breathing / pre-wave portal pose or brief stun lock.
2. `walking`: Articulated multi-segment sinusoidal crawl synced to `walkDistance` (`EXISTING` bob concept in `BattleScene.ts` L909, expanded to full segmented rigs).
3. `attacking`: Forward jaw/helmet bash loop against intact barricades, bulkheads, or Citadel gate.
4. `taking_damage`: `90ms` white hit-flash + recoil squash (`EXISTING` `hitFlashTimer` in `simulation.ts` L1174).
5. `death`: `0.35s` squash-pop comedic spin-out + `+Scrap` floating text (`EXISTING` timer in `simulation.ts` L981).
6. `special_ability`: Distinct pose per archetype—gap hop (`Fast Worm`), spinning drill nose (`Underground Worm`), war-bellow shockwave (`Dread Worm Titan`).

---

## 15. Weapons and Combat Calculations

- **Armor Damage Formula (`EXISTING` pattern in `simulation.ts` L1170–1172):**
  `effectiveArmor = enemy.armor * (1 - armorPierce)`  
  `damageDealt = max(minFloor, (rawDamage * splashFalloff - effectiveArmor) * brittleMultiplier)` (`minFloor = 3` `EXISTING`, `PROPOSED` retain `3`).
- **Ballistics (`EXISTING` in `simulation.ts` L1056–1062):** Gravity `GRAVITY_PX = 420` (`EXISTING` L33) applies to `Mortar` shells and tactical artillery; `Machine Gun` uses fast linear tracers; `Rocket Launcher` uses guided homing acceleration toward target `(x, y)` (or last known point if target dies); `Tesla` uses instant deterministic hop-search (`125–145px` hop radius, `18%` damage decay per hop, `EXISTING` pattern L997).
- **Secondary Weapons (`Bazooka`, `Cluster Bomb`, `Mole Drill`) & `SquadWormUnit`:** Currently `EXISTING` in `weapons.ts` and `simulation.ts`; active MVP inclusion vs. Workshop unlock tracked in **`OPEN_DECISIONS.md` (`OD-14`)**.

---

## 16. Wave Progression (`PROPOSED` 5-Wave Schedule)

| Wave | Name | Spawn Groups (`Count × Enemy @ Entry / Interval / Delay`) | Total Wave HP | Wave Rewards (`Kills + Clear`) | Pre-Wave Preview |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | Valley Scouts | `5× basic_worm` @ `entry_left_main` (`1.4s`, `0s`); `4× basic_worm` @ `entry_right_main` (`1.5s`, `2.0s`) | `585` | `108 + 65 = 173` | Left & Right Main badges |
| **2** | Ridge & Flank | `6× basic_worm` @ `entry_right_main` (`1.2s`, `0s`); `5× fast_worm` @ `entry_left_upper` (`1.1s`, `1.5s`) | `615` | `147 + 85 = 232` | Right Main + Left Upper badges |
| **3** | Subterranean Breach | `4× underground_worm` @ `entry_left_under` (`1.6s`, `0s`); `3× underground_worm` @ `entry_right_under` (`1.8s`, `2.0s`); `5× fast_worm` @ `entry_right_upper` (`1.1s`, `1.0s`) | `890` | `215 + 105 = 320` | Dual Underground + Right Upper badges |
| **4** | Iron Vanguard | `3× armored_worm` @ `entry_left_main` (`2.5s`, `0s`); `6× basic_worm` @ `entry_right_main` (`1.0s`, `1.0s`); `5× underground_worm` @ `entry_left_under` (`1.4s`, `2.5s`) | `1,510` | `262 + 135 = 397` | Armored + Mixed Multi-route badges |
| **5** | Titan Siege (Boss) | `1× dread_worm_titan` @ `entry_left_main` (`1.0s`, `0.5s`); `3× armored_worm` @ `entry_right_main` (`2.4s`, `2.0s`); `6× fast_worm` @ `entry_left_upper` (`0.95s`, `3.0s`); `5× underground_worm` @ `entry_right_under` (`1.3s`, `2.5s`) | `2,170` *(+summons)* | `430 + Victory` | Full 4-portal Boss Threat alert |

---

## 17. Difficulty Progression

- **Waves 1–2:** Teach dual-flank Main Ground coverage and Upper Ridge speed control.
- **Wave 3:** Introduces Underground bypass pressure requiring `Tesla` soil penetration or `pad_ug_1/2` alcove defense.
- **Wave 4:** Introduces high-armor `Armored Worm` checks requiring `Rocket Launcher`, `Tesla`, or `Lv.2–3` upgrades.
- **Wave 5:** Simultaneous 3-route Boss assault testing economy allocation, targeting priorities, structure integrity, and `Air Strike` timing.

---

## 18. Economy and Resource Rules (`PROPOSED` Values — Open Decisions `OD-02`, `OD-03`, `OD-04`)

- **Starting Resources (`Green Valley`):** `240 Scrap`, `20 Citadel HP` (`PROPOSED`). *(Existing V1 levels start at `220–260 Scrap` and `12–14 Lives`, `EXISTING` in `levels.ts`.)*
- **Tower Sell Refund (`PROPOSED`, `OD-02`):** `65%` of total invested Scrap (`base + upgrades`). Rapid mid-wave anti-exploit sell within `< 3.0s` of active-wave placement/upgrade drops to `45%` salvage, with a `1.5s` firing-commit lock. *(Existing `simulation.ts` L459 uses flat `70%` `EXISTING`.)*
- **Structure Repair (`PROPOSED`, `OD-04`):** Between waves only (`!waveActive`); full rebuild `35–55 Scrap`, partial repair prorated at `ceil((1 - hp/maxHp) * fullCost)` (`min 10 Scrap`).
- **Citadel Repair (`PROPOSED`):** `+1 HP` bonus on zero-leak wave clear (up to `20 max`), plus optional between-wave Emergency Patch (`+3 HP` for `65 Scrap`, max 1/wave).
- **Centralization (`PLANNED`):** All economic constants live in `src/game/data/economyConfig.ts`.

---

## 19. Air Strike Mechanics (`PROPOSED` Hybrid Rule — `OD-01`)

- *(Current `weapons.ts` L55–71 defines `air_strike` at `35 Scrap`, `11.0s` cooldown, `5` rockets, `44 dmg`, `54px` splash `EXISTING`.)*
- **V2 Target Behavior (`PROPOSED`):** **`40 Scrap` AND `14.0s` Global Cooldown** (starts ready at Wave 1). Player targets anywhere along surface/sky (`targetY` clamped `<= 445` so bombs never spawn underground); warning flare + siren plays (`0.35s`), followed by `5` staggered diagonal sky bombs (`52px` spacing, `48 dmg`, `56px` splash, `0.75` armor pierce) creating cosmetic craters and damaging surface/ridge enemies.

---

## 20. UI/UX and HUD

- **Screen Suite:** Main Menu (`TitleScreen`), Level Select (`Green Valley` unlocked + locked world previews), Upgrade Workshop (`Field Manual / Lab`, `OD-14`), Settings (`Audio`, `Zoom Reset`, `Co-op`), In-Game HUD (`Top Bar` + `Bottom Contextual Dock`), Tower Placement Preview, Tower Inspector (`Lv.1–3`, `Targeting`, `Sell`), Pause, Victory (Stars & stats), Defeat.
- **Top Bar (`≤ 48px`, `PROPOSED`):** Citadel HP (`20/20`), Scrap (`240`), Wave (`2/5` + progress bar), Enemies Remaining, Speed (`1x/2x`), Mute, Pause.
- **Bottom Contextual Dock (`≤ 86px`, `PROPOSED`):** Tabs (`Towers`, `Abilities`, `Defenses`, `Squad` if enabled) + primary `Launch Wave` CTA button. Only active tab cards display so **`>= 70%`** of viewport remains clear battlefield (`APPROVED` target).
- **Iconography (`APPROVED`):** Custom crisp SVGs (`GameIcons.tsx`) and existing/verified illustrations; **zero emojis** as final UI art.

---

## 21. Mobile and Desktop Behavior

- **Primary Mobile Target:** Landscape mobile viewports (`844×390`, `915×412`) with **`>= 44×44 CSS px`** touch hitboxes (`EXISTING` pattern in `GameHud.tsx` L296–494, preserved for V2).
- **Portrait Mobile Policy (`PROPOSED`, `OD-15`):** Portrait gameplay layout optimization is **deferred beyond MVP 1.0**. Opening in portrait shows scaled `Phaser.Scale.FIT` canvas with a dismissible *"Rotate device to landscape for best battlefield view"* banner while controls remain minimally clickable.
- **Desktop Behavior:** Full mouse hover range/LOS previews, keyboard shortcuts (`1–4` towers, `Space` launch wave, `P`/`Esc` pause, `M` mute, `R` restart — aligned with `APP_MAP.md` fix).

---

## 22. Camera Behavior

- **Default (`APPROVED`):** Locked `Full Battlefield View` (`1280×720` via `Phaser.Scale.FIT`, `autoCenter: CENTER_BOTH`, `EXISTING` in `createPhaserGame.ts` L16–19).
- **Accessibility Zoom (`APPROVED`):** Optional pinch-to-zoom or HUD zoom toggle (`1.0x` to `1.6x` `PROPOSED`) with clamped pan bounds and an always-visible one-tap **`Reset View`** button snapping smoothly back to `1.0x`.

---

## 23. Audio Architecture

- **Engine (`EXISTING`):** `SoundEngine` (`src/game/audio/soundEngine.ts` L1–134) uses zero-asset procedural Web Audio API synthesis with mute toggle `[M]` and gesture unlock.
- **V2 Additions (`PLANNED`):** Add `rocket` whoosh, `air_strike` warning siren + sequential boom cadence, `structure_crack`, `structure_collapse`, and `repair` metallic chime.

---

## 24. Multiplayer Architecture (`OD-08` through `OD-11`)

- **Current Verified Reality (`STATICALLY_VERIFIED`):** `server.ts` (L1–361) provides room codes, SSE event broadcast, WebRTC signaling, and `NetCommand` relay with `cmdId` deduplication (`seenCmdIds`) and server-stamped `player` (`L312–315`). `server.ts` does **not** run `GameSimulation`, hardcodes `VALID_LEVELS` (L11), and lacks live mid-match state snapshot sync.
- **MVP 1.0 Policy (`APPROVED`):**
  1. Single-player modes (`wave_defense`, `turn_tactical`, local pass-and-play `coop_hybrid`) run **100% client-side with zero dependency on `server.ts`**.
  2. Preserve Express + WebRTC command relay for optional 2P co-op: update `VALID_LEVELS` (`green_valley`), add V2 command types (`REPAIR_STRUCTURE`, `REPAIR_CITADEL`, `SET_TARGETING`), and send deterministic RNG seed on room join.
  3. **Deferred to V1.1 (`PLANNED_ONLY`):** Server-authoritative simulation ticks, server-side economy/cheat validation, and live mid-wave state-snapshot reconnect recovery.

---

## 25. Simulation and Rendering Separation

- **Strict Boundary (`EXISTING` & `APPROVED`, `AGENTS.md` L9):**
  - `src/game/rules/` and `src/game/terrain/` MUST NEVER import `phaser` or browser DOM globals.
  - `BattleScene` consumes read-only snapshots and discrete `GameEvent` items (`consumeEvents()`) and routes inputs back via `NetCommand` dispatch.
  - React HUD syncs only on discrete signature changes (`emitHudSnapshot`, `BattleScene.ts` L395–403), never on raw 60Hz tick frames.

---

## 26. Data Models and Interfaces

Core contracts to extend cleanly in `src/game/types.ts`:
- `ElevationTier`: `'high_ridge' | 'elevated_deck' | 'main_ground' | 'underground'`.
- `BuildPadDef`: `{ id, x, y, elevationTier, allowedTowers, supportingStructureId? }`.
- `RouteNode` / `RouteEdge` / `RouteGraph`: Formal graph nodes (`entry | waypoint | branch | merge | conditional | destination`) and edges (`requiredStructureId`, `blockingStructureId`, `fallbackEdgeId`).
- `DestructibleStructure`: `{ id, kind, x, y, hp, maxHp, stage, rebuildCost }`.
- `TowerDef` (V2): `{ id, name, category, levels: [TowerLevelStats, TowerLevelStats, TowerLevelStats], requiresOpenSky, penetratesSoil, allowedElevationTiers }`.
- `EnemyInstance` (V2): adds `animState: EnemyAnimState`, `currentEdgeId`, `edgeProgress01`, `layer`, `inUndergroundTunnel`, `attackingStructureId?`, `rerouteVisitedNodes`.
- `SaveSnapshot` (`SAVE_VERSION = 2`): adds `structures`, `padBindings`, `starsEarned`.

---

## 27. Error Handling

- **Level Data Integrity:** `validateLevelData()` rejects maps missing entries, destinations, >=4 valid pads, or unbroken fallback paths (`EXISTING` pattern extended for `RouteGraph`).
- **Save Corruption Recovery:** `saveSystem.ts` maintains primary + backup keys (`EXISTING` L11–12) and safely resets/ignores mismatched `SAVE_VERSION` snapshots without crashing.
- **Network Failures:** `MultiplayerClient` falls back gracefully from WebRTC DataChannel to Express SSE relay (`EXISTING` L235–240, L303) and never blocks single-player boot if `/api/rooms` is unreachable.

---

## 28. Performance Requirements (`OD-12`)

- **Frame-Time Targets (`PROPOSED`):** Desktop `<= 16.67ms` avg (`60 FPS`), Mobile Landscape `<= 33.3ms` avg (`30 FPS` floor, `60 FPS` stretch — `PERFORMANCE_BUDGET.md` L4–5).
- **Budgets (`EXISTING` + `PROPOSED`):**
  - Zero-GC circular particle pool (`96` items, `EXISTING` in `BattleScene.ts` L112).
  - Dirty-chunk-only `CanvasTexture` terrain redraws (`16×16` chunks, `EXISTING`).
  - Cache static parallax sky/hill/cutaway soil layers into offscreen textures (`PROPOSED` Phase 5) to minimize mobile canvas overdraw.

---

## 29. Accessibility and Usability

- Minimum **`44 × 44 CSS px`** interactive hitboxes (`APPROVED` design goal).
- High-contrast text strokes (`hud-text-stroke`), colorblind-safe non-hue indicators (icons + numeric HP/cost labels + shape silhouettes).
- Honors `prefers-reduced-motion` (`EXISTING` in `src/index.css` L40–45) and supports optional `1.0x–1.6x` canvas zoom + one-tap reset (`APPROVED`).

---

## 30. Asset Requirements

Three-stage asset decoupling (`APPROVED` strategy):
1. **Stage 1 (Phases 1–4):** High-contrast vector/Graphics placeholders & debug route overlays so simulation/combat test early.
2. **Stage 2 (Phase 5):** Articulated multi-segment cartoon worms (all 6 anim states), Lv.1–3 tower evolutions, 8-layer parallax Green Valley, and custom SVG UI icons.
3. **Stage 3 (Phase 8):** Reuse verified `title_bg`, `side_sky_backdrop`, `commander_portrait`, and `soil_texture_tile` (subject to Owner commercial review per `ASSET_PROVENANCE.md`) or commission final production spritesheets.

---

## 31. Technical Dependencies

- **Runtime (`EXISTING`, `package.json` L14–27):** `phaser@^4.2.1`, `react@^19.0.1`, `react-dom@^19.0.1`, `express@^4.21.2`, `lucide-react@^0.546.0`, `motion@^12.23.24`, `dotenv@^17.2.3`. *(Note: `@google/genai` and `vitest` exist in `package.json` `EXISTING`—do not remove or modify dependencies during documentation phase.)*
- **Tooling (`EXISTING`, `package.json` L28–38):** `typescript@^7.0.2`, `vite@^8.3.0`, `@tailwindcss/vite@^4.3.3`, `tsx@^4.21.0`.

---

## 32. Implementation Phases

| Phase | Milestone Name | Primary Deliverables | Gate |
| :--- | :--- | :--- | :--- |
| **Phase 0** | Technical Baseline | Feature branch, baseline tests, `vite build` & `node server.ts` verification | `T0-01..03` pass |
| **Phase 1** | Green Valley Prototype | 2D Side-View default, `SideTerrain` Green Valley, Citadel (`x=640`), 10 Pads, Zoom/Reset | Playable full-view map |
| **Phase 2** | Multi-Route Graph | `RouteGraph` (3 routes, 6 entries), `validateLevelData` V2, 5-wave spawner & portal previews | Worms traverse all 3 routes |
| **Phase 3** | Towers, LOS & Economy | 4 MVP towers × 3 levels, `Rocket Launcher`, LOS/underground rules, `'last'` target, `65%/45%` sell, `Air Strike` | Combat & economy unit tests pass |
| **Phase 4** | Destructible Structures | `StructureManager` (8 structures), barrier attacks, `drop_fall` bridge collapse recovery, `SAVE_VERSION = 2` | Zero stuck enemies on collapse |
| **Phase 5** | Art, Rigs & Audio | 8-layer environment, 6-state articulated worms, Lv.1–3 tower art, enriched Web Audio | Readable visual silhouettes |
| **Phase 6** | Mobile-First UI/UX | Main Menu, Level Select, Workshop, Settings, Top Bar (`<=48px`), Bottom Dock (`<=86px`), Pad Preview, Inspector | `>=70%` clear view & `>=44px` targets |
| **Phase 7** | Balance & Co-Op Sync | 5-wave headless economy simulation (`7A`) + non-blocking Express/WebRTC V2 relay sync (`7B`) | 3 strategies balanced; P1/P2 hash match |
| **Phase 8** | Browser QA & RC | Full Playwright E2E (`1280×720` & `844×390`), performance trace, provenance & doc finalization | Zero console errors; RC sign-off |

---

## 33. Acceptance Criteria (MVP 1.0 Release Candidate)

1. App opens directly into `Green Valley` 2D Side-View Full Battlefield (`1280×720` fit) with no isometric mode in primary play.
2. All 6 entries, 3 route tiers (`Upper`, `Main`, `Underground`), 10 non-grid pads, and Central Citadel are clearly visible and functional.
3. All 4 towers (`Machine Gun`, `Mortar`, `Rocket Launcher`, `Tesla`) build on valid pads, upgrade across `Lv.1 → Lv.2 → Lv.3`, honor LOS/underground/priority rules, and refund deterministically (`65%` / `45%` anti-exploit).
4. All 5 enemy classes (`Basic`, `Fast`, `Armored`, `Underground`, `Dread Worm Titan`) display all 6 animation states and never soft-lock, freeze, or teleport when structures collapse.
5. Full 5-wave campaign completes cleanly on both Victory and Defeat states, saves/loads cleanly via `SAVE_VERSION = 2`, and maintains `>= 70%` clear battlefield visibility with `>= 44×44px` hitboxes in landscape mobile (`844×390`) and desktop (`1280×720`).
