---
name: game-security-review
description: Audits external skills, dependencies, input validation, storage safety, and secret hygiene.
---

# game-security-review

## Trigger Conditions
Before installing external skills/packages or adding server/multiplayer routes.

## Inputs & Outputs
- **Inputs**: AI_SKILLS_CATALOG.md, package.json, src/
- **Outputs**: Security sign-off and rejected-skill audit notes

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`AI_SKILLS_CATALOG.md, SKILLS_INSTALLATION_REPORT.md, package.json`

## Acceptance Criteria
Zero hardcoded secrets, zero unverified remote scripts, MIT/Apache-2.0 verified deps.

## Failure Conditions
Blindly executing install scripts or storing secrets in client code.

## Verification Requirements
Audit every installed skill and dependency license.
