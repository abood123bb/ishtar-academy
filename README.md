# ISHTAR FOOTBALL ACADEMY

A mobile-first Arabic/English academy portal. The supplied academy crest is retained unchanged at `public/ishtar-academy-logo.webp`.

## Current implementation status

- React + Vite responsive frontend, RTL Arabic-first styling and language toggle.
- Player, parent, coach and admin navigation previews. The role switch is a **design preview only**, not authentication or authorization.
- Initial Supabase schema covering identity, branches, age categories, players, parent links, coaches, teams, sessions, QR attendance, trials/admissions, evaluations, matches/stats, achievements, challenges, training videos, subscriptions/payments, expenses, products/variants/inventory, orders, conversations/messages, notifications, restricted health records, AI-character consent/jobs, settings and audit logs.
- RLS policies and private storage buckets are included as a starting security baseline and require a full review against the final operating procedures before production.
- Edge-function foundations: short-lived QR generation, check-in validation, consent-checked AI job creation, and a disabled WhatsApp provider adapter.

**Not production-ready yet:** real authentication screens and recovery flows, final role-specific CRUD screens, provider-specific WhatsApp OTP, actual AI image generation, push notifications, complete financial/order workflows, full audit triggers, automated tests, production deployment and device testing. No sample dashboard figures are live academy data.

## Local development

1. Install Node.js 20+.
2. `npm install`
3. Copy `.env.example` to `.env` and add the Supabase project URL and public anon key.
4. `npm run dev`
5. `npm run build` for a production bundle.

Without environment variables, the UI can still be previewed, but database features are not connected.

## Supabase setup

1. Create a Supabase project and configure phone authentication, SMS provider and redirect URLs.
2. Review and apply `supabase/migrations` in order using Supabase CLI or the SQL editor.
3. Deploy Edge Functions with Supabase CLI. Configure secrets server-side only: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ORIGIN`.
4. Keep `service_role` and all provider tokens out of browser code and `VITE_*` variables.
5. Configure approved WhatsApp Business provider mapping and rate limiting before enabling OTP. The included endpoint intentionally does not send messages yet.
6. Configure AI image provider only after explicit cost approval, privacy review, signed consent flow and private object storage. The current function creates a consent-checked job only; it does not generate an image.
7. Review RLS policies with separate test accounts for every role. In particular, test guardian-child links, coach team assignment, minors' files, health data, payment proofs and order ownership.

## Secure first admin

Do not create an admin role from the browser or public signup metadata. Create the first administrator through a trusted, one-time server-side bootstrap after verifying the owner's identity; assign `profiles.role='admin'` from a secure SQL/service-role context, require password change, enable MFA where supported, and remove/disable the bootstrap path. Never commit credentials or service keys.

## Hosting

The frontend is compatible with Cloudflare Pages (build command `npm run build`, output directory `dist`). Supabase remains the backend. Configure production domain and auth redirect allowlist before public launch. Hosting, paid tiers, domain purchases and third-party providers require the owner's approval.

## Important safety and privacy rules

- Browser role toggles are cosmetic. Server-side profile roles and RLS are authoritative.
- Health records are staff-only in this baseline and should be further restricted to specifically authorized staff, with explicit parent/guardian consent and retention rules.
- Private media buckets are not public. Use short-lived signed URLs after authorization.
- QR codes expire quickly, are hashed in storage, and duplicate attendance is blocked by a unique constraint. Review replay/rate-limit controls before production.
- AI player portraits are optional, consent-gated, private, previewable and deletable. Minors require guardian consent. No paid provider is called by the included code.
- No real player, attendance, payment or performance data should be seeded into production as sample data.

## Delivery truth / next work

Read `docs/FINAL-DELIVERY-STATUS.md` and `docs/FEATURE-CHECKLIST.md` before using this package. This is a development foundation, not a completed production app. In particular, most module pages are currently navigation placeholders, and the role selector is not authentication. External provider integration is intentionally left disabled until the owner chooses providers and approves any costs.

## Local preview data

The module workspace lets you add/delete sample records and the trial form stores sample requests in this browser's localStorage. This is only for interface review. It is not shared with other devices, not backed up to a server, and must not be used as the academy's real player, financial, medical, or attendance records. The role switch is a visual preview only, not authentication or authorization.

## Login and role-based UI preview (December 2026)
The first screen is now a dedicated sign-in page. The local preview accepts these demonstration credentials:

- General administrator: username `Ishtar`, password `AaBb1234`.
- Player demo: username `player`, password `player123`.
- Parent demo: username `parent`, password `parent123`.
- Coach demo: username `coach`, password `coach123`.

These credentials are **local preview-only**. The administrator check in the browser is not secure and must not be used for a public/production deployment. Before launch, create the administrator through a protected server-side bootstrap process, hash credentials, enforce password change, and use Supabase Auth plus server-side role checks/RLS. Ordinary public registration is represented in the UI but needs backend signup and phone verification.

The standalone `preview.html` demonstrates the login flow and separate role landing pages without installing npm packages. Keep `ishtar-academy-logo.webp` beside it when opening the file.

## December 2026 UI refinement
The latest UI pass adopts the approved white-first visual direction: white and soft-grey surfaces, navy structure and controls, and restrained antique-gold highlights. Dedicated preview layouts have been added for the player profile, AI character flow, academy store, performance, achievements, matches, and training schedule. `preview.html` is a standalone local interface preview; its sample accounts and sample metrics are demonstration-only and do not authenticate against a production backend.

## Important status
This delivery is a UI/prototype iteration, not a production-ready academy platform. Supabase migrations and edge-function scaffolding are included but have not been applied to a live project or security-tested. WhatsApp OTP, AI character generation, QR attendance, payments, push notifications, and real store checkout require provider configuration and end-to-end testing. Do not use demo credentials for real accounts.

## Static ISHTAR player viewer prototype

A draft implementation is available on branch `avatar/static-3d-viewer-prototype` and PR #5. It adds a Three.js GLB viewer in the player's character area:
- Load a local `.glb` model from the phone/computer.
- Drag or touch-drag to orbit the camera; pinch/wheel to zoom; reset to front view.
- Embedded GLTF animation clips are ignored; the player mesh remains still.
- The viewer is separate from the experimental photo-to-3D builder below.
- GitHub Actions run 50054201943 passed dependency installation, structural project checks and the Vite production build for head `8b818dc6b8b85f1a019fe549318ca21a868a8c31`.
- Android interaction testing and preview deployment are not yet complete. Keep PR #5 draft until the generated player GLB is visually reviewed and camera controls are checked on a phone.

## In-house static 3D avatar prototype

The player AI-character screen includes an experimental browser-side photo-to-3D builder:
- Uses MediaPipe Face Landmarker and Pose Landmarker models with CPU inference in the browser.
- Uses Delaunator to triangulate detected facial landmarks and project the uploaded portrait as a face texture.
- Builds approximate static Three.js head/hair/body geometry and samples visible ISHTAR chest identifiers from the uploaded portrait.
- Supports camera orbit/zoom and exports a binary GLB through Three.js GLTFExporter, then validates it by reading it back with GLTFLoader.
- No paid inference API, fal credits, or hosted avatar service is used. The photo is processed in the browser.
- MediaPipe task models are downloaded from Google's public model hosting and jsDelivr on first use; internet access is required.

**Quality boundary:** this is not FIFA-level photogrammetry. The face is a triangulated front surface; side/back facial geometry, hair detail, cloth, anatomy and the unseen lower body are approximated. Structural validation does not measure identity similarity or visual quality. Do not present it as a finished player likeness until visually inspected from multiple angles and tested on a phone.
