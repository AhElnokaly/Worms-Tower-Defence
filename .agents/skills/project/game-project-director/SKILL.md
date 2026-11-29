---
name: game-project-director
description: Coordinates roadmap milestones, architecture decisions, and phase gates for Burrow Bastion.
---

# game-project-director

## Trigger Conditions
When initiating a phase, resolving cross-discipline conflicts, or auditing milestone readiness.

## Inputs & Outputs
- **Inputs**: Milestone brief, GDD, ROADMAP.md
- **Outputs**: Phase plan, decision records, updated ROADMAP.md and CHANGELOG.md

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`docs/, ROADMAP.md, CHANGELOG.md, GDD.md`

## Acceptance Criteria
All phase acceptance criteria pass tests and owner-facing Arabic summary is accurate.

## Failure Conditions
Skipping verification gates or introducing proprietary lock-in.

## Verification Requirements
Run unit tests and compile checks before closing any milestone.
