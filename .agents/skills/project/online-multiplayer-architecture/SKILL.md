---
name: online-multiplayer-architecture
description: Architects Stage 3 room management, server-authoritative sync, reconnection, and persistence.
---

# online-multiplayer-architecture

## Trigger Conditions
When planning or building online co-op rooms and anti-desync protocols.

## Inputs & Outputs
- **Inputs**: MULTIPLAYER_ARCHITECTURE.md
- **Outputs**: Room lifecycle, state hash sync, and reconnect architecture

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`MULTIPLAYER_ARCHITECTURE.md`

## Acceptance Criteria
Zero paid networking activated without owner approval; clear protocol spec.

## Failure Conditions
Client-trusted authoritative damage or unapproved paid backend.

## Verification Requirements
Review protocol invariants against simulation events.
