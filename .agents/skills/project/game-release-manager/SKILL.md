---
name: game-release-manager
description: Executes final build, lint, unit tests, browser verification, screenshots, and release notes.
---

# game-release-manager

## Trigger Conditions
Before declaring any milestone or vertical slice complete.

## Inputs & Outputs
- **Inputs**: TEST_STRATEGY.md, CHANGELOG.md, dist/
- **Outputs**: Verified build, passing test report, screenshots, and release summary

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`TEST_STRATEGY.md, CHANGELOG.md, README.md`

## Acceptance Criteria
compile_applet, lint_applet, unit tests, and Playwright checks all pass after last edit.

## Failure Conditions
Claiming tests passed without running them after final edits.

## Verification Requirements
Execute full verification pipeline and inspect screenshots.
