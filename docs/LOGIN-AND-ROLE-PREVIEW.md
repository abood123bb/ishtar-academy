# Login and role preview

The UI now starts at a dedicated sign-in page rather than opening a dashboard directly.

## Local demonstration accounts

| Role | Username | Password |
|---|---|---|
| General administrator | `Ishtar` | `AaBb1234` |
| Player | `player` | `player123` |
| Parent | `parent` | `parent123` |
| Coach | `coach` | `coach123` |

## Important security boundary

These are demo-only credentials checked by the client in this preview. They are not production authentication. Never deploy the browser-side administrator credential check. Production must authenticate through Supabase Auth or another trusted backend, provision the initial administrator server-side with a password hash, force a password change, and enforce role/record scope using database policies and server-side authorization.

## Opening the standalone preview

Extract the ZIP, keep `preview.html` and `ishtar-academy-logo.webp` in the same folder, then open `preview.html` in Chrome. This preview does not require npm installation. The React/Vite source uses `src/main.jsx` and `src/styles.css` for the main application.
