---
name: game-performance-qa
description: Enforces 30-60 FPS mobile budgets, zero-GC particle pooling, and localized dirty-chunk terrain updates.
---

# game-performance-qa

## Trigger Conditions
When profiling frame times, memory, or mobile responsiveness.

## Inputs & Outputs
- **Inputs**: PERFORMANCE_BUDGET.md, BattleScene.ts, SideTerrain.ts
- **Outputs**: Measured frame timing, zero-GC pools, and mobile layout checks

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`PERFORMANCE_BUDGET.md, src/game/phaser/`

## Acceptance Criteria
Zero per-frame texture allocations; mobile touch targets >= 44px.

## Failure Conditions
Allocating canvases in update() or backdrop-blur over WebGL.

## Verification Requirements
Run Playwright desktop + mobile checks and verify zero console errors.
