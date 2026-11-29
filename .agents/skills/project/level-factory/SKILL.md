---
name: level-factory
description: Maintains the reusable Level Data Schema and automated validation rejecting impossible or broken levels.
---

# level-factory

## Trigger Conditions
When authoring or generating new campaign maps or waves.

## Inputs & Outputs
- **Inputs**: levels.ts, levelValidator.ts
- **Outputs**: Validated LevelDef entries and validation test coverage

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/data/levels.ts, src/game/rules/levelValidator.ts`

## Acceptance Criteria
All shipped levels pass validateLevelData with reachable paths and balanced income.

## Failure Conditions
Unreachable citadels or soft-locked wave economies.

## Verification Requirements
Run validateLevelData in unit tests on every level edit.
