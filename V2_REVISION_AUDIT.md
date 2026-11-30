# V2 REVISION AUDIT (`V2_REVISION_AUDIT.md`)

This audit documents the exact transition from the V1 prototype & initial implementation plan to **V2 (`implementation_plan_v2.md`)**, including resolved contradictions between existing repository documents and verified source code.

---

## 1. Conflicts Discovered Between Existing Docs & Actual Source Code

1. **Keyboard Shortcut Mismatch (`APP_MAP.md` vs. `App.tsx` & `GameHud.tsx`):**
   - `APP_MAP.md` L12 documents: `"الأبراج [1-3]، الأسلحة التكتيكية [4-6]"` (3 towers, 3 weapons).
   - Actual `src/App.tsx` L290–301 maps `1–4` to 4 towers (`acorn_gatling`, `mortar_lobber`, `frost_spire`, `tesla_arc`) and `5–8` to 4 weapons (`bazooka_shell`, `cluster_bomb`, `mole_drill`, `air_strike`), matching `GameHud.tsx` L466 & L517.
   - *Impact:* Documentation trailed v0.2.0 code additions. V2 aligns keyboard hints and `GameHud.tsx` with the 4-tower + ability structure.
2. **Incomplete Catalogs (`GDD.md` vs. `towers.ts`, `weapons.ts`, `enemies.ts`):**
   - `GDD.md` L15–29 lists only 3 towers, 3 weapons, and 3 enemies, omitting `tesla_arc` (`src/game/data/towers.ts` L136–179), `air_strike` (`src/game/data/weapons.ts` L55–71), and `brood_queen` (`src/game/data/enemies.ts` L46–59).
3. **Perspective Conflict (`README.md`, `GAME_FEATURES.md`, `TitleScreen.tsx`, `simulation.ts` vs. Locked V2 Spec):**
   - Existing `README.md` L16–18 and `simulation.ts` L104 default to `sunken_terraces` (`cameraMode: 'isometric'`).
   - Locked V2 design mandates **2D Side View ONLY** for primary gameplay, retiring isometric from primary MVP play.
4. **Multiplayer Architecture Overstatement (`MULTIPLAYER_ARCHITECTURE.md` vs. `server.ts`):**
   - `MULTIPLAYER_ARCHITECTURE.md` L19–22 describes server-authoritative `GameSimulation` execution and `SaveSnapshot` reconnect recovery.
   - Actual `server.ts` (L1–361) does **not** import `GameSimulation`, performs command-relay + `seenCmdIds` deduplication only, keeps max `300` raw commands in `history` (L320–323), and hardcodes old `VALID_LEVELS` (L11).
   - *Resolution:* V2 explicitly documents multiplayer as *command relay + deterministic client execution* for MVP, keeping single-player 100% offline-independent and deferring server-authoritative validation to V1.1 (`OD-08`–`OD-11`).
5. **Unused Dependency & Missing Test Script (`package.json` vs. `TEST_STRATEGY.md`):**
   - `package.json` L26 declares `"vitest": "^5.1.2"`, while `src/game/rules/simulation.test.ts` L1–2 uses `node:test` run via `npx --yes tsx --test` (`TEST_STRATEGY.md` L4) with no `"test"` script in `package.json`.

---

## 2. Preserved Decisions
- **Stack Preservation:** Kept Phaser `4.2.1`, React `19`, TypeScript `7`, Tailwind CSS `4`, Vite `8`, and Express `4` (`package.json` L14–38).
- **Architecture Isolation:** Preserved `AGENTS.md` L9 boundary (zero Phaser/DOM imports inside `src/game/rules/` and `src/game/terrain/`).
- **Terrain & Serialization Engine:** Preserved `SideTerrain`'s `160×90` `Uint8Array` grid, `16×16` dirty-chunk redraws, and RLE save encoding (`SideTerrain.ts` L17–214), avoiding costly full-canvas redraws or pixel-physics rewrites.
- **Audio & Transport Foundations:** Preserved Web Audio `SoundEngine` (`soundEngine.ts`) and Express SSE + WebRTC `MultiplayerClient` (`multiplayerClient.ts`).

---

## 3. Corrected Decisions (V1 → V2)
1. **Honest Evidence Labeling:** Replaced blanket "verified" statements with exact evidence tags (`TEST_VERIFIED`, `STATICALLY_VERIFIED`, `PARTIALLY_IMPLEMENTED`, `PLANNED_ONLY`, `UNKNOWN`) tied to file paths and line numbers, explicitly distinguishing executed checks (`12/12` `simulation.test.ts`, `tsc --noEmit`) from `NOT_RUN` checks (`vite build`, Playwright, mobile profiling, live 2P sync).
2. **Numerical Status Discipline:** Tagged every gameplay number in `implementation_plan_v2.md` as `APPROVED`, `EXISTING`, `PROPOSED`, or `UNKNOWN` so provisional balance values are never mistaken for locked decisions.
3. **Primary Perspective Pivot:** Corrected default map from isometric `sunken_terraces` (`simulation.ts` L104, `App.tsx` L50) to `green_valley` (`cameraMode: 'side'`, Central Citadel `x=640`).
4. **Tower Roster & Upgrade Structure:** Replaced `frost_spire` in MVP active lineup with `rocket_launcher`, refactored `TowerDef.upgrades` (`types.ts` L82, currently 2-branch Lv.2 cap) to 3 sequential levels (`Lv.1 → Lv.2 → Lv.3`), and added `'last'` to `TargetingPriority` (`types.ts` L43).
5. **Structure vs. Crater Separation:** Added explicit `DestructibleStructure` entities (`bridge`, `barricade`, `tunnel_barrier`, `tower_deck`) instead of allowing `SideTerrain.carveCrater` (`SideTerrain.ts` L134–176) to alter route geometry unchecked.

---

## 4. Added Specifications in V2
- **Full `Green Valley` Coordinate Map:** Logical `1280×720` geometry, HUD safe bands (`81.4%` vertical clear space), asymmetrical Left/Right elevations, 6 exact entry coordinates, and 10 exact build-pad coordinates (`Section 6` & `Section 11`).
- **Formal `RouteGraph` & `RouteIntegrityResolver`:** Typed nodes (`entry`, `waypoint`, `branch`, `merge`, `conditional`, `destination`), `progress01 >= 0.72` vs. `< 0.72` `drop_fall` rules (`OD-06`), simultaneous collapse ordering, and cycle prevention (`Section 7`–`8`).
- **Three-Stage Asset Strategy:** Functional placeholders (Phases 1–4) → Cohesive prototype rigs/art (Phase 5) → Final production review (Phase 8), preventing art blockers (`Section 30`).
- **Mandatory Phase 0 & Granular Backlog (`IMPLEMENTATION_BACKLOG.md`):** Added Phase 0 baseline verification and broke Phases 0–8 into 35 scoped, dependency-ordered tasks.
- **Explicit Quality Gates & Open Decisions Register (`OPEN_DECISIONS.md`):** Defined 10 non-substitutable QA gates and 15 formal open decisions (`OD-01`–`OD-15`).

---

## 5. Deferred Features & Unknowns
- **Deferred:** Portrait-mode split UI optimization (`OD-15`), server-authoritative simulation & mid-match reconnect snapshot sync (`OD-08`–`OD-11`), World 2–5 2D side-view maps, `Frost-Spore` tower, and secondary abilities (`Mega Bomb`, `Teleport`, `Tunnel Buster`, `Reinforcements`).
- **Unknowns Requiring Runtime Verification:** Exact Git commit/branch (no `.git` folder locally), `"start": "node server.ts"` execution under target Node (`OD-05` / `T0-02`), physical mobile frame times (`OD-12`), commercial clearance of the 4 existing `.jpg` assets (`ASSET_PROVENANCE.md`), and empirical 5-wave balance feel (Phase 7).

---

## 6. Changes Requiring Product Owner Approval
See `OPEN_DECISIONS.md` (`OD-01` through `OD-15`) — notably:
- `Air Strike` cost + cooldown hybrid rule (`OD-01`),
- `65%` sell refund & `45%` rapid-sale anti-exploit penalty (`OD-02`),
- `70%` tower salvage & deck rebuild cost (`OD-03`, `OD-04`),
- Underground Mortar/Rocket ceiling restriction (`OD-05`),
- Bridge collapse `0.72` transition threshold (`OD-06`),
- Archival vs. deletion of `IsometricTerrain` (`OD-13`),
- Keeping or gating `Bazooka` / `Cluster Bomb` / `Mole Drill` & Workshop meta-progression (`OD-14`),
- Portrait orientation deferral (`OD-15`).
