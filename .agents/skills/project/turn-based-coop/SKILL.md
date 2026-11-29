---
name: turn-based-coop
description: Owns Turn-Based Tactical Combat and same-device Cooperative Hybrid (Team Turn & Individual Turns).
---

# turn-based-coop

## Trigger Conditions
When modifying AP budgets, turn transitions, or cooperative planning phases.

## Inputs & Outputs
- **Inputs**: CoopState, simulation.ts, GameHud.tsx
- **Outputs**: Deterministic planning/execution phase loop

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/rules/simulation.ts, src/components/GameHud.tsx`

## Acceptance Criteria
Both Team Turn and Individual Turns alternate cleanly and execute combat phases.

## Failure Conditions
Stuck turns or unspendable AP deadlocks.

## Verification Requirements
Unit test turn rotation and verify HUD state transitions.
