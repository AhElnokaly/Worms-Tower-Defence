---
name: hybrid-camera-design
description: Maintains the dual Isometric 2.5D and Side-View Artillery camera presentation architecture.
---

# hybrid-camera-design

## Trigger Conditions
When building or modifying levels, projections, or camera-specific controls.

## Inputs & Outputs
- **Inputs**: LevelDef, IsometricTerrain, SideTerrain
- **Outputs**: Consistent world-to-screen transforms and camera test scenes

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/game/terrain/, src/game/phaser/BattleScene.ts`

## Acceptance Criteria
Both camera modes render cleanly and support full aiming/building interactions.

## Failure Conditions
Assuming automatic conversion without level-specific layout.

## Verification Requirements
Verify both scenes visually in browser captures.
