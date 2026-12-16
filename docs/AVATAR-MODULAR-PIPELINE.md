# ISHTAR Player Avatar — Modular Reconstruction Plan

Status: research and architecture decision; NOT implemented or visually validated.
Date: 2026-12-16

## User acceptance target

A modern AAA football-game player model (EA SPORTS FC / FIFA visual direction), not cartoon, anime, a flat generated image, or a generic avatar. The player's own visible facial identity and hair must remain recognisable. The final output must be a real rigged 3D model (GLB/glTF) with rotation and football animations, wearing the ISHTAR kit.

## Why the current implementation is rejected

supabase/functions/ai-character/index.ts currently sends one portrait and a long prompt to Cloudflare FLUX 2 Klein, then stores one PNG. This is a stochastic full-image generation task; it does not construct separate face, hair, body, kit and rig assets. It cannot guarantee identity or kit fidelity. It must not be treated as the 3D avatar system.

## What EA's workflow teaches us

EA describes player-head scanning as photogrammetry: many photographs are matched using distinctive facial details to build a 3D face map; artists then refine the scan and complete texture work against reference photos. Source: https://www.ea.com/news/in-their-own-words-scanning-the-stars-in-ea-sports-fifa

Implication: a single frontal selfie cannot provide a FIFA-quality, accurate 360-degree identity. ISHTAR should use guided capture (front, left/right 3/4, left/right profile, and ideally a short slow head-turn video under even light). For the body, capture full-body front/side/back or a short guided turn video. The app must explain capture quality and request guardian consent for minors.

## Modular pipeline (do not use one image generator for all parts)

1. **Face identity / head geometry**
   - Detect and validate one face using MediaPipe Face Landmarker (Apache-2.0).
   - Fit facial landmarks to a legally usable parametric head; refine face silhouette, jaw, cheekbones, nose bridge/tip, eye spacing and chin.
   - Transfer/project the real photo texture only where the source image supports it. Never hallucinate unseen head surfaces and mark confidence for hidden regions.
   - Candidate method inspected in nirholas/three.ws: MediaPipe landmarks, face geometry morph, projective texture transfer and GLB-preserving skinning/blendshapes. Do not copy its templates or deploy its service blindly; inspect all transitive assets and data licenses first.
   - Source: https://github.com/nirholas/three.ws/blob/main/docs/avatar-reconstruction.md

2. **Hair as a separate asset**
   - Segment hair from the source photos (MediaPipe/face parsing where license permits).
   - Fit a separate hair cap/card/strand asset to scalp landmarks; choose curl pattern, density, hairline and length from multiple views.
   - Keep hair geometry/material separate from head geometry so it can be replaced or tuned without changing facial identity.
   - Do not infer the back of the hairstyle from a single frontal image.

3. **Body shape and pose**
   - Candidate: Meta SAM 3D Body estimates a full-body 3D mesh from a single image, optionally guided by keypoints/masks; it uses MHR representation. The body estimate is a starting point, not a verified exact body scan.
   - MHR (Momentum Human Rig) supplies parametric body/head identity, a skinned mesh, LODs, pose correctives and facial expression controls. MHR repository is Apache-2.0.
   - Sources: https://github.com/facebookresearch/sam-3d-body ; https://github.com/facebookresearch/MHR
   - Checkpoint access is gated through Hugging Face and requires acceptance of the SAM License. Verify all terms and checkpoint access before download/use.

4. **ISHTAR kit as a separate skinned garment**
   - Build one academy-owned jersey, shorts, socks and boots asset; preserve original ISHTAR crest, colors and player number.
   - Skin the kit to the same approved skeleton and fit it to body proportions. Do not ask a generative image model to invent the uniform.
   - Add home/away/training kits as separate material/garment variants.

5. **Rigging and animation**
   - Use MHR skeleton or a compatible humanoid skeleton; export rigged GLB.
   - Add licensed football idle, jog, sprint, kick, celebration and goalkeeper clips. Retarget clips to the approved skeleton and test joints, hands, feet and clothing deformation.
   - Preserve facial expression blendshapes where supported.

6. **Assembly and viewer**
   - Join face/head, separate hair, body and kit in Blender as deterministic assets.
   - Validate mesh topology, UVs, skin weights, material slots, GLB load and animation names.
   - Render in the ISHTAR app with Three.js GLTFLoader, OrbitControls and AnimationMixer. Support drag rotation, zoom, kit selection and animation preview.
   - Store source photo privately; only persist generated assets and metadata with explicit player/guardian consent and retention controls.

## GitHub candidates inspected

| Repository | Useful part | Important limitation |
|---|---|---|
| https://github.com/nirholas/three.ws | A detailed modular selfie-to-rigged-GLB architecture: face texture, geometry morph, projective texturing, MHR body template, hair shading and animation | Large, integrated product repo (about 3.35 GB reported by GitHub); not a drop-in library. Audit exact assets and runtime services before reuse. |
| https://github.com/facebookresearch/MHR | Parametric rigged human mesh, identity parameters, pose, facial expressions, LODs and GLB export | Body/head model, not a face-from-photo identity solver by itself. |
| https://github.com/facebookresearch/sam-3d-body | Single-image full-body mesh recovery using MHR | Hugging Face checkpoint access required; SAM License applies. A single image is not a multi-view scan. |
| https://github.com/ffunch/vrm-avatar-maker | CC0 body, hair, face and clothing assets; browser editor; GLB/VRM output | Its photo mode explicitly promises resemblance, not likeness; useful as a modular asset/editor reference, not the final face-identity solution. |
| https://github.com/yfeng95/DELTA | Separates body, hair and clothing and supports novel views/animation | Research-only non-commercial license; exclude from ISHTAR production. |
| https://github.com/rohitt-prog/3D-Face-Reconstruction | MICA + SMIRK + FLAME face reconstruction and GLB export | No explicit repository license found; manifest lists MICA, FLAME and InsightFace weights as research/non-commercial. Do not use for commercial academy production. |

## Download / execution status and blocker

- Source files and documentation were inspected through the connected GitHub integration.
- A local git clone attempt from the current execution container failed because outbound DNS/network access to github.com is unavailable.
- Desktop Commander reports that no user device is connected, so there is currently no authorized computer on which to download repositories, install PyTorch/Blender/model weights, or run GPU inference.
- No third-party repository has been installed into the ISHTAR app, no paid service has been activated, and no test avatar has been generated by this research step.
- Do not claim the pipeline works until the real player photo has been processed and the resulting GLB has been inspected from front, side and back.

## Prototype order

1. First test the face-only path with a consented multi-view player capture. Compare face shape, eye spacing, nose, mouth, skin tone, age appearance and hairline against the source. Reject if identity changes.
2. Separately test MHR/SAM 3D Body on full-body capture and inspect anatomy, proportions and mesh quality.
3. Create/fit the academy kit as its own skinned garment asset.
4. Assemble head + hair + body + kit, rig, and validate GLB animation.
5. Only after visual acceptance, design a production worker/API and integrate with Supabase. No vendor subscription or model spend without explicit user approval.

## Hard acceptance gates

- No cartoon/anime/chibi or generic face.
- Face identity must be judged separately from body and kit; one good component cannot hide a failed component.
- Hairline and hairstyle must match source views; no guessed back-of-head details without multi-view capture.
- Full kit is jersey + shorts + socks + boots, with correct ISHTAR crest and shirt number.
- Output is a true rigged GLB, not a PNG or a flat 2.5D card.
- Must rotate smoothly on a phone and play at least idle + run + kick without mesh collapse.
- Must be license-cleared for commercial academy use and safe for minors' images.

## User decision — static player, camera-only interaction (2026-12-16)

This section supersedes the animation and rigging requirements above. The user clarified that the player must remain completely still in one neutral display pose. The user moves the camera around the player; the player does not move.

### Final interaction requirements
- A true 3D GLB/glTF player model, not a PNG or 2.5D card.
- Player mesh remains fixed in a neutral standing display pose. No walking, running, idle loop, kicking, celebration, facial animation, or animation controls.
- Camera-only controls: drag/orbit 360 degrees around the stationary model, zoom in/out, and optionally reset camera to front view.
- The viewer must show front, both sides, rear and close-up facial detail.
- Use Three.js GLTFLoader + OrbitControls (or an equivalent viewer). Do not add AnimationMixer, animation clips, a motion rig, or animation UI.
- A skeleton is not required for the initial static viewer. Use a stable neutral-pose mesh; only add a minimal skinning rig later if a clothing/body customization workflow genuinely requires it.
- Keep head/face, hair, body and ISHTAR kit as separable authoring assets during construction so each can be corrected independently; assemble them into one static GLB for display.
- Acceptance test: model stays motionless while camera orbit and zoom work smoothly on Android/mobile; compare face and hair against the source from all available views.

### Revised build order
1. Reconstruct and approve the face/head identity first.
2. Build and fit separate hair geometry.
3. Create the neutral standing body mesh.
4. Fit the academy jersey, shorts, socks and boots as separate assets/materials.
5. Assemble and export one static GLB with correct materials and textures.
6. Add a mobile Three.js viewer with orbit, zoom and front-reset only.
7. Validate on a phone and inspect front/side/back. No animation/rigging work is in scope unless the user asks later.
