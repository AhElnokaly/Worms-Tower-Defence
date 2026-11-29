---
name: game-requirements-analyst
description: Translates owner creative direction into testable gameplay specifications and acceptance criteria.
---

# game-requirements-analyst

## Trigger Conditions
When new features, modes, or balance requirements are requested.

## Inputs & Outputs
- **Inputs**: Owner prompt, GDD.md, GAME_FEATURES.md
- **Outputs**: Updated GAME_FEATURES.md and measurable acceptance tests

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`GAME_FEATURES.md, TEST_STRATEGY.md, src/game/types.ts`

## Acceptance Criteria
Every requirement maps to an automated or browser-verified check.

## Failure Conditions
Ambiguous or untestable feature specs.

## Verification Requirements
Verify every feature has deterministic unit or Playwright checks.
