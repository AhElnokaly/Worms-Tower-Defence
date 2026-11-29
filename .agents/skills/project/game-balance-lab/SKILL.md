---
name: game-balance-lab
description: Audits wave HP growth, tower DPS efficiency, scrap income, and upgrade break-even points.
---

# game-balance-lab

## Trigger Conditions
When tuning numbers in towers.ts, enemies.ts, weapons.ts, or waves.

## Inputs & Outputs
- **Inputs**: data/*.ts, levelValidator.ts
- **Outputs**: Balanced curve metrics with zero impossible walls

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/data/, src/game/rules/levelValidator.ts`

## Acceptance Criteria
Opening wave is approachable; later waves punish single-tower spam.

## Failure Conditions
Runaway exponential walls or trivial waves.

## Verification Requirements
Run levelValidator and simulated combat tests.
