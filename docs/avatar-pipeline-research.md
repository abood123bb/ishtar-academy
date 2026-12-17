# ISHTAR avatar pipeline — open-source reuse audit

Reviewed: 2026-12-17

## Decision on vixues/LeAgent

Repository: https://github.com/vixues/LeAgent  
License: Apache-2.0 (repository LICENSE checked directly).

LeAgent is a substantial desktop agent platform (FastAPI/Python 3.11+, React 19, desktop shell) with a composable game-art workflow. Its documented game-art pipeline has typed IMAGE / VIDEO / MESH3D sockets, reference-based media artifacts, preview nodes, a quality gate, bounded iterative refinement, and an engine export step.

Important limitation discovered in its own source documentation: the default offline generation backend emits deterministic minimal-valid PNG / MP4 / GLB bytes for demos and hermetic tests. It does not perform real identity-preserving human reconstruction. Real mesh generation requires an HTTP mesh backend configured through an external service. Therefore the "offline 3D generation" claim must not be mistaken for a real free photo-to-human model generator.

Integration decision:
- Do not embed the full LeAgent desktop application into the ISHTAR mobile app. Its runtime and dependency stack are materially different and far larger than this React/Vite client.
- Do not copy its art-node implementation into ISHTAR; that would add an unrelated orchestration stack without solving face identity.
- Reuse the sound architectural ideas only: typed asset stages, preview-before-export, a real quality gate, bounded refinement, and explicit artifact metadata.
- No LeAgent source code has been copied into this repository; its Apache-2.0 license does not need to be applied to the independently written ISHTAR component. If code is copied in a future change, preserve the Apache-2.0 license and required notices.

Sources:
- https://github.com/vixues/LeAgent
- https://github.com/vixues/LeAgent/blob/main/LICENSE
- https://github.com/vixues/LeAgent/blob/main/backend/docs/workflow-engine/art-asset-nodes.md

## ISHTAR implementation

The in-house photo builder remains independent: MediaPipe face/pose landmarks, Delaunator triangulation, Three.js static geometry and GLB export. A structural gate was added to reject empty/invalid geometry and GLB export now round-trips through GLTFLoader before download.

The gate checks mesh count, approximate triangle count and basic bounds only. It does NOT evaluate facial similarity, photorealism, hair fidelity, anatomy, or shirt accuracy. Those still require visual human review against the source portrait.

## Constraints and current status

- User explicitly prohibits paid services/credits; none used for this work.
- No portrait was committed to GitHub.
- No LeAgent desktop app installed or connected.
- The in-house builder has not yet passed a verified CI build or an Android browser run. Keep PR #5 draft.
