---
name: worms-td-game-design
description: Owns the core hybrid Tower Defense + Artillery + Destructible Terrain gameplay loop and IP originality.
---

# worms-td-game-design

## Trigger Conditions
When designing mechanics, economy pacing, or tactical synergies.

## Inputs & Outputs
- **Inputs**: GDD.md, tower/weapon/enemy catalogs
- **Outputs**: Balanced mechanic specs and data definitions

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`GDD.md, src/game/data/, src/game/rules/simulation.ts`

## Acceptance Criteria
Mechanics reinforce terrain deformation and strategic tower placement without copying protected IP.

## Failure Conditions
Protected IP references or disconnected mechanics.

## Verification Requirements
Run simulation tests across all modes.
