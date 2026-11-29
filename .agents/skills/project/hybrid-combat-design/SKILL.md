---
name: hybrid-combat-design
description: Integrates automatic tower defense firing with manual ballistic artillery and physics knockback.
---

# hybrid-combat-design

## Trigger Conditions
When tuning projectile arcs, wind, splash damage, or hitstop.

## Inputs & Outputs
- **Inputs**: simulation.ts, weapons.ts, towers.ts
- **Outputs**: Responsive combat feel, hitstop, and deterministic impact resolution

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/rules/simulation.ts, src/game/phaser/BattleScene.ts`

## Acceptance Criteria
Projectiles collide accurately with terrain and enemies in both views.

## Failure Conditions
Frame-rate dependent physics or missed collisions.

## Verification Requirements
Unit test ballistic impacts and inspect combat captures.
