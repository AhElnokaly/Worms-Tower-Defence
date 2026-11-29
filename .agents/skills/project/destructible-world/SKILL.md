---
name: destructible-world
description: Implements Stages A-E of chunked/grid destructible terrain, collision updates, and localized A* rerouting.
---

# destructible-world

## Trigger Conditions
When modifying terrain deformation, crater carving, or navigation updates.

## Inputs & Outputs
- **Inputs**: IsometricTerrain.ts, SideTerrain.ts, BattleScene.ts
- **Outputs**: Performant dirty-chunk terrain updates and dynamic navigation

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/terrain/, src/game/rules/simulation.ts, src/game/phaser/BattleScene.ts`

## Acceptance Criteria
Explosions carve real collision geometry and alter enemy paths without per-pixel physics lag.

## Failure Conditions
Full-map redraws per frame or stale collision masks.

## Verification Requirements
Unit test surface lowering, barricade blasting, and chunk dirtying.
