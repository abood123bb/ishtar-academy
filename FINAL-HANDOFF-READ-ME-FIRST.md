# ISHTAR ACADEMY — consolidated handoff

This is the consolidated project package. It contains the current React/Vite application, standalone preview, original academy crest, Supabase schema/migrations, and Edge Function foundations. Use this package as the single current handoff rather than the earlier V1/V2/V3 continuation archives.

## What is genuinely implemented
- Responsive Arabic-first / English-toggle application shell and original academy branding.
- Separate UI navigation previews for player, parent, coach, and general manager.
- Local demonstration registration form and manager review/approve/reject flow.
- Local demo attendance and trial-request interactions where provided by the source.
- Supabase schema and security-policy starting point, plus server-function scaffolding.
- PWA manifest and service-worker foundation.

## What is NOT complete or live
This project is not production-ready. The role switch and demo credentials are not secure authentication. LocalStorage records do not sync across devices. No live Supabase project has been configured; migrations have not been applied to a live database; RLS has not been tested with real role accounts. WhatsApp OTP delivery, AI image generation, camera QR scanning, push notifications, full finance/store workflows, backups, monitoring, and production deployment are not activated. Sample dashboard numbers are not academy data.

## External setup that cannot be completed without owner-controlled accounts
1. Create/configure the Supabase project and provide its project URL and public anon key through private environment settings (never paste service-role keys into chat or frontend).
2. Review and apply migrations, securely bootstrap the first manager, and test RLS.
3. Choose/approve an SMS or WhatsApp OTP provider and configure server-side secrets.
4. Choose/approve an AI image provider and any associated costs; keep tokens server-side.
5. Configure hosting/domain/HTTPS and run device, backup/restore, and security tests.

No paid service has been activated and no secret keys are included.

## Local preview
The standalone `preview.html` / `ISHTAR-ACADEMY-PREVIEW.html` can be opened for a visual review without npm. For the full React project, use Node.js 20+, `npm install`, then `npm run dev`; run `npm run check` for the structural check and `npm run build` for a production build after dependencies are available.

## Validation performed for this handoff
`node scripts/check-project.mjs` passed. This is a structural check only, not a production build, database test, security test, or mobile-device QA.
