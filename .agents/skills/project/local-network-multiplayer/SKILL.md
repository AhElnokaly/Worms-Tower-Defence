---
name: local-network-multiplayer
description: Architects Stage 2 local Wi-Fi multiplayer over WebRTC DataChannels and lightweight signaling.
---

# local-network-multiplayer

## Trigger Conditions
When designing or implementing peer-to-peer LAN co-op synchronization.

## Inputs & Outputs
- **Inputs**: MULTIPLAYER_ARCHITECTURE.md, simulation.ts
- **Outputs**: Provider-agnostic transport interface and WebRTC signaling spec

## Workflow
1. Inspect existing project files inside the allowed scope before editing.
2. Preserve deterministic separation between pure rules (`src/game/rules/`) and rendering (`src/game/phaser/`, `src/components/`).
3. Implement the smallest complete, testable change.
4. Update relevant documentation and verify against acceptance criteria.

## Allowed File Scope
`MULTIPLAYER_ARCHITECTURE.md, src/game/rules/simulation.ts`

## Acceptance Criteria
Deterministic action commands serialize cleanly; Web Bluetooth remains optional.

## Failure Conditions
Locking logic to a paid relay or mandatory Web Bluetooth.

## Verification Requirements
Validate command serialization and protocol docs.
