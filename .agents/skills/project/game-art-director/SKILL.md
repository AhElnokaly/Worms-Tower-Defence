---
name: game-art-director
description: Enforces original cartoon-2.5D visual identity, palette, lighting, and readability on mobile screens.
---

# game-art-director

## Trigger Conditions
When creating or updating visual assets, HUD styling, or canvas rendering.

## Inputs & Outputs
- **Inputs**: ART_BIBLE.md, ASSET_PROVENANCE.md
- **Outputs**: Art-compliant assets, shaders, and canvas render passes

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`ART_BIBLE.md, ASSET_PROVENANCE.md, src/assets/, src/game/phaser/`

## Acceptance Criteria
Consistent outlines, warm palette, >=85% unobstructed playfield, zero pixel-art fallback.

## Failure Conditions
Placeholder boxes or external unverified image URLs.

## Verification Requirements
Inspect desktop and mobile screenshots via playwright-cli.
