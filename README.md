ISHTAR FOOTBALL ACADEMY

## Static ISHTAR player viewer prototype

A draft implementation is available on branch `avatar/static-3d-viewer-prototype` and PR #5. It adds a Three.js GLB viewer in the player's character area:
- Load a local `.glb` model from the phone/computer.
- Drag or touch-drag to orbit the camera; pinch/wheel to zoom; reset to front view.
- Embedded GLTF animation clips are ignored; the player mesh remains still.
- The viewer is separate from the experimental photo-to-3D builder below.
- GitHub Actions run 50054201943 passed dependency installation, structural project checks and the Vite production build for head `8b818dc6b8b85f1a019fe549318ca21a868a8c31`.
- Android interaction testing and preview deployment are not yet complete. Keep PR #5 draft until the generated player GLB is visually reviewed and the camera controls are checked on a phone.

## In-house static 3D avatar prototype

The player AI-character screen includes an experimental browser-side photo-to-3D builder:
- Uses MediaPipe Face Landmarker and Pose Landmarker models with CPU inference in the browser.
- Uses Delaunator to triangulate detected facial landmarks and project the uploaded portrait as a face texture.
- Builds approximate static Three.js head/hair/body geometry and samples visible ISHTAR chest identifiers from the uploaded portrait.
- Supports camera orbit/zoom and exports a binary GLB through Three.js GLTFExporter, then validates it by reading it back with GLTFLoader.
- No paid inference API, fal credits, or hosted avatar service is used. The photo is processed in the browser.
- MediaPipe task models are downloaded from Google's public model hosting and jsDelivr on first use; internet access is required.

**Quality boundary:** this is not FIFA-level photogrammetry. The face is a triangulated front surface; side/back facial geometry, hair detail, cloth, anatomy and the unseen lower body are approximated. Structural validation does not measure identity similarity or visual quality. Do not present it as a finished player likeness until it is visually inspected from multiple angles and tested on a phone.
