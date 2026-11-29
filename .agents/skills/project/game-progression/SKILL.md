---
name: game-progression
description: Plans and implements the 5-world, 50-level campaign schema, unlocks, and reward loops.
---

# game-progression

## Trigger Conditions
When extending worlds, unlockables, or campaign progression persistence.

## Inputs & Outputs
- **Inputs**: ROADMAP.md, levels.ts, saveSystem.ts
- **Outputs**: Structured progression data and unlock hooks

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/data/, src/game/rules/saveSystem.ts, ROADMAP.md`

## Acceptance Criteria
Campaign structure scales cleanly without hardcoding single-map assumptions.

## Failure Conditions
Hardcoded progression blockers.

## Verification Requirements
Verify level/reward schema fields and save compatibility.
