# DOCUMENTATION INDEX (`DOCUMENTATION_INDEX.md`)

**Project:** `Burrow Bastion: Worms Tower Defense` (`AhElnokaly/Worms-Tower-Defence`)  
**Documentation Baseline:** V2 Authoritative Package (`2026-11-29`)

---

## 1. Quick Navigation — Authoritative V2 Suite (Start Here)

| File | Purpose | Authoritative Status | Link |
| :--- | :--- | :--- | :--- |
| **V2 Implementation Plan** | Complete 33-section design, coordinate geometry, `RouteGraph`, structures, tower/enemy specs, HUD/UX, audio, co-op policy, phases, and RC criteria | **AUTHORITATIVE DESIGN SPEC** | [`implementation_plan_v2.md`](./implementation_plan_v2.md) |
| **Implementation Backlog** | Scope boundaries (MVP vs. deferred vs. V1.1+), milestones, critical path, and **35** execution tasks (`T0-01`–`T8-04`) with 13 structured fields each | **AUTHORITATIVE EXECUTION PLAN** | [`IMPLEMENTATION_BACKLOG.md`](./IMPLEMENTATION_BACKLOG.md) |
| **Open Decisions Register** | **15** unresolved / provisional decisions (`OD-01`–`OD-15`) requiring Product Owner approval or scope confirmation (`PROPOSED` values never silently locked) | **AUTHORITATIVE APPROVAL QUEUE** | [`OPEN_DECISIONS.md`](./OPEN_DECISIONS.md) |
| **Implementation Evidence** | Truthful codebase audit across **16** subsystems with exact file/line citations, verification labels, and executed vs. `NOT_RUN` test log | **AUTHORITATIVE CODEBASE TRUTH** | [`IMPLEMENTATION_EVIDENCE.md`](./IMPLEMENTATION_EVIDENCE.md) |
| **V2 Revision Audit** | Exact doc-vs-code conflicts discovered, preserved V1 foundations, V1→V2 corrections, new V2 specs, and deferred/unknown items | **AUTHORITATIVE DELTA LOG** | [`V2_REVISION_AUDIT.md`](./V2_REVISION_AUDIT.md) |
| **Documentation Index** | This navigation hub, reading order by role, legacy doc cross-reference, and AI agent workflow protocol | **NAVIGATION HUB** | [`DOCUMENTATION_INDEX.md`](./DOCUMENTATION_INDEX.md) |

---

## 2. Recommended Reading Order

### For the Product Owner / Creative Director
1. [`V2_REVISION_AUDIT.md`](./V2_REVISION_AUDIT.md) — See what changed from V1 and what doc-vs-code conflicts were uncovered.
2. [`OPEN_DECISIONS.md`](./OPEN_DECISIONS.md) — Review and approve or override `OD-01` through `OD-15` (especially `OD-01`–`OD-06`, `OD-13`–`OD-15`).
3. [`implementation_plan_v2.md`](./implementation_plan_v2.md) (Sections 1–6, 10–22, 32–33) — Confirm Green Valley gameplay, HUD proportions, and MVP acceptance criteria.

### For Gameplay & Architecture Engineers
1. [`IMPLEMENTATION_EVIDENCE.md`](./IMPLEMENTATION_EVIDENCE.md) — Understand exact existing modules vs. `PLANNED_ONLY` gaps.
2. [`implementation_plan_v2.md`](./implementation_plan_v2.md) (Sections 6–19, 24–28, 32) — Inspect exact coordinate geometry, `RouteGraph`, `StructureManager`, targeting/LOS rules, and interfaces.
3. [`IMPLEMENTATION_BACKLOG.md`](./IMPLEMENTATION_BACKLOG.md) — Execute tasks sequentially from Phase 0 (`T0-01`) following the critical path.
4. [`AGENTS.md`](./AGENTS.md) — Follow workspace isolation rules (no Phaser/DOM inside `rules/` or `terrain/`).

### For UI/UX, Art & QA Engineers
1. [`implementation_plan_v2.md`](./implementation_plan_v2.md) (Sections 6, 14, 20–23, 28–30, 33).
2. [`ART_BIBLE.md`](./ART_BIBLE.md) & [`ASSET_PROVENANCE.md`](./ASSET_PROVENANCE.md) — Palette, `#1C1917` cartoon outline standards, and asset licensing status.
3. [`IMPLEMENTATION_BACKLOG.md`](./IMPLEMENTATION_BACKLOG.md) (Phases 5, 6, 8) & [`IMPLEMENTATION_EVIDENCE.md`](./IMPLEMENTATION_EVIDENCE.md) (Section 2 `NOT_RUN` checks).

---

## 3. Relationship to Existing V1 / Legacy Root Documents

Earlier V1 prototype documents remain in `/` for historical context and provenance; where any conflict exists, **the V2 suite takes precedence**:

| Legacy File | Status Relative to V2 | Notes |
| :--- | :--- | :--- |
| [`AGENTS.md`](./AGENTS.md) | **Active Workspace Rules** | Keep zero-Phaser/DOM boundary in `rules/` & `terrain/` and mandatory test/build gate order. |
| [`ASSET_PROVENANCE.md`](./ASSET_PROVENANCE.md) | **Active Provenance Ledger** | Tracks 4 existing `.jpg` images requiring Owner commercial review prior to commercial distribution. |
| [`ART_BIBLE.md`](./ART_BIBLE.md) | **Supporting Reference** | Cartoon `#1C1917` outline palette preserved; V2 Sections 14 & 30 govern 6-state rigs and 3-stage art. |
| [`PERFORMANCE_BUDGET.md`](./PERFORMANCE_BUDGET.md) | **Aligned Reference** | Desktop `60 FPS` / Mobile `30–60 FPS` targets incorporated into V2 Section 28 & `OD-12`. |
| [`TECH_STACK_DECISION.md`](./TECH_STACK_DECISION.md) | **Aligned Reference** | Phaser 4 + React 19 + TypeScript + Express stack preserved. |
| [`TEST_STRATEGY.md`](./TEST_STRATEGY.md) | **Partially Superseded** | Unit runner notes still valid; V2 test suites & E2E gates defined in `IMPLEMENTATION_BACKLOG.md` (`T0-03`, `T2-01`–`T8-03`). |
| [`MULTIPLAYER_ARCHITECTURE.md`](./MULTIPLAYER_ARCHITECTURE.md) | **Superseded by V2** | Claimed server-authoritative simulation & snapshot reconnect; corrected in `V2_REVISION_AUDIT.md` & V2 Section 24 (`OD-08`–`OD-11`). |
| [`GDD.md`](./GDD.md), [`APP_MAP.md`](./APP_MAP.md), [`GAME_FEATURES.md`](./GAME_FEATURES.md), [`GAME_ARCHITECTURE.md`](./GAME_ARCHITECTURE.md), [`ROADMAP.md`](./ROADMAP.md), [`README.md`](./README.md) | **Superseded by V2** | Reflect V1 hybrid isometric prototype (`v0.2.0`); see `V2_REVISION_AUDIT.md` Section 1 for exact resolved contradictions (`T8-04` updates `README.md` at RC). |
| [`AI_SKILLS_CATALOG.md`](./AI_SKILLS_CATALOG.md), [`AI_TOOLS_AUDIT.md`](./AI_TOOLS_AUDIT.md), [`SKILLS_INSTALLATION_REPORT.md`](./SKILLS_INSTALLATION_REPORT.md), [`CHANGELOG.md`](./CHANGELOG.md) | **Historical Reference** | Retained as V1 discovery/setup records (`CHANGELOG.md` to be updated at `T8-04`). |

---

## 4. Mandatory Rules for Future AI Coding Agents

1. **Read First:** Before editing any `.ts`/`.tsx` file, read [`implementation_plan_v2.md`](./implementation_plan_v2.md), [`IMPLEMENTATION_BACKLOG.md`](./IMPLEMENTATION_BACKLOG.md), [`IMPLEMENTATION_EVIDENCE.md`](./IMPLEMENTATION_EVIDENCE.md), and [`OPEN_DECISIONS.md`](./OPEN_DECISIONS.md).
2. **Never Silently Lock `PROPOSED` Items:** If implementing a task tied to an `OPEN — PROPOSED` or `OPEN — REQUIRES_APPROVAL` decision (`OD-01`–`OD-15`), confirm Product Owner approval first or isolate the value in `economyConfig.ts` / feature flags as explicitly reversible.
3. **Follow Phase Order:** Complete Phase 0 (`T0-01`–`T0-03`) before Phase 1–4 engine work, and keep single-player simulation isolated from Phaser, DOM, and `server.ts`.
4. **Enforce Verification Integrity:** Every code task must pass its `Required tests` (`tsx --test`, `tsc --noEmit`, `vite build`, Playwright where applicable), and documentation must never claim `TEST_VERIFIED` or `RUNTIME_VERIFIED` for `NOT_RUN` checks.
5. **Update Statuses Truthfully:** Update task statuses in [`IMPLEMENTATION_BACKLOG.md`](./IMPLEMENTATION_BACKLOG.md) and evidence in [`IMPLEMENTATION_EVIDENCE.md`](./IMPLEMENTATION_EVIDENCE.md) as milestones close.
