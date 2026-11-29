---
name: tower-defense-systems
description: Manages tower categories, targeting priorities, upgrade branches, and resource/sell economies.
---

# tower-defense-systems

## Trigger Conditions
When adding towers, upgrade branches, or targeting logic.

## Inputs & Outputs
- **Inputs**: towers.ts, simulation.ts
- **Outputs**: Data-driven tower entries and strategic upgrade choices

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/data/towers.ts, src/game/rules/simulation.ts, src/components/GameHud.tsx`

## Acceptance Criteria
Every upgrade creates a meaningful tactical tradeoff (e.g., burst vs armor pierce).

## Failure Conditions
Pure stat bloat or dominant single tower.

## Verification Requirements
Verify build, target cycle, upgrade, and sell in unit tests and UI.
