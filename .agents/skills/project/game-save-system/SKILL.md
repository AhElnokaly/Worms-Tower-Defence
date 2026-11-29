---
name: game-save-system
description: Owns versioned JSON save/restore, atomic backup fallback, and destructible terrain serialization.
---

# game-save-system

## Trigger Conditions
When modifying SaveSnapshot, RLE terrain encoding, or storage keys.

## Inputs & Outputs
- **Inputs**: saveSystem.ts, simulation.ts
- **Outputs**: Crash-safe versioned save/load with terrain state preservation

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/rules/saveSystem.ts, src/game/terrain/`

## Acceptance Criteria
Saved craters, towers, scrap, and waves restore accurately with backup fallback.

## Failure Conditions
Unversioned saves or lost terrain craters on reload.

## Verification Requirements
Unit test full save/restore round-trip.
