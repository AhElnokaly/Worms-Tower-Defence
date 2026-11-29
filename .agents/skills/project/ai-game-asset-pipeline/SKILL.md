---
name: ai-game-asset-pipeline
description: Manages ethical AI asset generation, licensing provenance, and compression for web delivery.
---

# ai-game-asset-pipeline

## Trigger Conditions
When generating images, textures, or portraits with AI tools.

## Inputs & Outputs
- **Inputs**: Art brief, asset slot list
- **Outputs**: Generated assets in src/assets/images/ and updated ASSET_PROVENANCE.md

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`src/assets/, ASSET_PROVENANCE.md, ART_BIBLE.md`

## Acceptance Criteria
Every asset has verified provenance, license record, and zero broken paths.

## Failure Conditions
Unrecorded AI assets or commercial license violations.

## Verification Requirements
Verify all asset URLs load with 200 status in headless Chromium.
