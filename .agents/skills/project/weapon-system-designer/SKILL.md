---
name: weapon-system-designer
description: Designs tactical artillery weapons including Bazooka, Cluster Bombs, Air Strikes, and Earth-Shakers.
---

# weapon-system-designer

## Trigger Conditions
When creating or balancing manual player weapons and trajectory previews.

## Inputs & Outputs
- **Inputs**: weapons.ts, simulation.ts
- **Outputs**: Weapon definitions, split-munition logic, and trajectory arc math

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/data/weapons.ts, src/game/rules/simulation.ts`

## Acceptance Criteria
Wind curve, cluster split, and crater carving work predictably.

## Failure Conditions
Missing trajectory feedback or zero terrain interaction.

## Verification Requirements
Test weapon impact and crater formation in both modes.
