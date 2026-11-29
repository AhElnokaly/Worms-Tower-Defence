---
name: enemy-design
description: Defines enemy archetypes (fast, armored, flying, boss) with distinct traversal and counterplay.
---

# enemy-design

## Trigger Conditions
When adding enemy classes, animations, or status reactions.

## Inputs & Outputs
- **Inputs**: enemies.ts, simulation.ts, BattleScene.ts
- **Outputs**: Distinct enemy behaviors, visual silhouettes, and counter-mechanics

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/data/enemies.ts, src/game/rules/simulation.ts, src/game/phaser/BattleScene.ts`

## Acceptance Criteria
>=3 distinct traversal/combat profiles readable at mobile scale.

## Failure Conditions
Identical seek-only enemies.

## Verification Requirements
Verify ground crater slowing, flying bypass, and armor mitigation.
