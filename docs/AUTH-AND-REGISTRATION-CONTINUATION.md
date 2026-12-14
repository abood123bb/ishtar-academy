# Supabase Auth and player registration continuation

## Implemented in the app
- Removed the hard-coded demo administrator/player/parent/coach credentials from the login flow.
- Login now uses Supabase Auth with the guardian's Iraqi phone number and password.
- Iraqi local mobile numbers beginning with `07` are normalized to `+9647...` before Auth requests.
- The app loads the user's `profiles` row and trusts its database `role`; the browser cannot choose or elevate a role.
- Player sign-up sends the registration details as Auth metadata. After a verified session is available, the app creates a `players` row with `status='pending'`, linked to the authenticated profile.
- The existing RLS policy permits a player to insert only their own pending player record.

## One additive database migration
Apply `supabase/migrations/202612140001_player_registration_fields.sql` once in Supabase SQL Editor. It only adds `age` and `player_phone` columns to `public.players`; it does not drop, truncate, or recreate tables. The app's player insert expects these columns.

## Supabase phone authentication
In Supabase Authentication settings, enable Phone sign-in and configure an SMS provider. If phone confirmation is enabled, a new player must complete the SMS verification before signing in; after the first verified sign-in, the app creates the pending player row.

## Manager access
Manager access is based only on the trusted `profiles.role` value (`admin` or `staff`). Do not create an administrator from the public registration screen and do not put a service-role key in the app. Assign the manager role through a trusted administrative process only.

## Validation status
- `node scripts/check-project.mjs`: passed.
- TypeScript JSX transpilation syntax check: passed.
- Full Vite build: not run; dependency installation timed out in this environment.
- Live Supabase Auth, SMS delivery, RLS, and player insert: not tested against the user's project from this workspace.
