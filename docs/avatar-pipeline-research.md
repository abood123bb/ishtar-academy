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
- Reuse sound architectural ideas only: typed asset stages, preview-before-export, quality gates, bounded refinement, and explicit artifact metadata.
- No LeAgent source code has been copied into this repository. If code is copied in a future change, preserve Apache-2.0 license and required notices.

Sources:
- https://github.com/vixues/LeAgent
- https://github.com/vixues/LeAgent/blob/main/LICENSE
- https://github.com/vixues/LeAgent/blob/main/backend/docs/workflow-engine/art-asset-nodes.md

## ISHTAR implementation

The in-house photo builder uses MediaPipe face/pose landmarks, Delaunator triangulation, and Three.js static geometry and GLB export. It performs structural mesh checks and re-reads the exported GLB through GLTFLoader before download.

The face surface is a triangulated front texture projected from the supplied portrait. Rear/side facial geometry, hair detail, shirt volume, anatomy, and the unseen lower body remain approximate. The gate checks mesh count, approximate triangle count and basic bounds only; it does NOT evaluate facial similarity, photorealism, hair fidelity, anatomy, or shirt accuracy. Those still require visual human review against the source portrait.

Recent refinements:
- Face mesh is normalized to the detected face bounding box rather than assuming the face is centered at a fixed scale.
- Shirt crest and player-number crops scale relative to the reference portrait dimensions.
- CI structural checks now explicitly verify avatar dependencies, viewer files and required implementation markers.

## Constraints and current status — 2026-12-17

- User explicitly prohibits paid services/credits; none used.
- No portrait was committed to GitHub.
- No LeAgent desktop app installed or connected; its workflow ideas only were adopted.
- GitHub Actions run 50054201943 passed dependency installation, project structural check, and Vite production build for head commit 8b818dc6b8b85f1a019fe549318ca21a868a8c31.
- PR #5 is open, draft, and currently mergeable. It is intentionally not merged or deployed.
- No Android browser interaction test, preview deployment, or visual inspection of an exported GLB has occurred.
- The generated avatar is an experimental geometry approximation, not a finished identity-preserving FIFA-level character.
