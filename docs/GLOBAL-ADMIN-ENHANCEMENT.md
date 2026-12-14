# ISHTAR Academy — Global Admin Workspace Enhancement

## Included in this iteration
- Replaced the admin home dashboard's static overview cards with a manager command center and direct navigation to core operational areas.
- Added locally calculated admin counters based on the records available in the current browser preview. No invented production totals are presented as live data.
- Added JSON export for the preview data.
- Added create, edit, delete, and backup actions to the shared management workspace for the supported record modules.
- Added a dedicated admin trial-request review area with accept/reject status actions.
- Added an admin attendance register with manual record creation and present/absent status updates.
- Added responsive admin command-center styling for mobile and desktop.
- Preserved the academy's existing official logo and white-first navy/gold visual direction.

## Important operating boundary
This remains a **local demo/preview build**. Records are stored in the browser's localStorage and are not synchronized between users or devices. Demo admin sign-in remains a preview-only credential flow. The attendance QR scanner, secure role enforcement, real player accounts, payment processing, notifications, cloud backups, and cross-device data synchronization are not production-connected in this package.

## Verification
- `node scripts/check-project.mjs`: passed.
- TypeScript JSX parser/transpiler check for `src/main.jsx`: passed with zero diagnostics.
- Full Vite production build: not run because dependencies could not be installed in this environment (npm registry unavailable and offline cache missing `@supabase/supabase-js`).
- Live Supabase migrations, RLS tests, and device/browser QA: not run; no Supabase project credentials or connected production backend were supplied.

## Next production milestone
Connect a real Supabase project, apply migrations, implement row-level security and server-side admin bootstrap, then replace all local preview persistence with authenticated database operations. Only after those checks should the product be called production-ready.
