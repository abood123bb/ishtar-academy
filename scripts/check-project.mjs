import fs from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const required = [
  'src/main.jsx','src/styles.css','src/lib/supabase.js','public/ishtar-academy-logo.webp','public/manifest.webmanifest','public/sw.js',
  'supabase/config.toml','supabase/migrations/202612120001_core.sql',
  'supabase/migrations/202612120002_storage_and_security.sql',
  'supabase/migrations/202612120003_checkout_and_profile_guards.sql',
  'supabase/migrations/202612120004_coach_scope_and_messaging.sql',
  'supabase/migrations/202612120005_sensitive_write_guards.sql',
  'supabase/migrations/202612140001_player_registration_fields.sql',
  'supabase/functions/create-qr-session/index.ts','supabase/functions/check-in/index.ts',
  'supabase/functions/ai-character/index.ts','supabase/functions/send-whatsapp-otp/index.ts',
  'docs/FEATURE-CHECKLIST.md','.env.example'
];
const missing = required.filter(p=>!fs.existsSync(path.join(root,p)));
if(missing.length){console.error('Missing required project files:',missing.join(', '));process.exit(1)}
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
if(!pkg.dependencies?.react || !pkg.dependencies?.['@supabase/supabase-js']) throw new Error('Missing core dependencies');
const sql=required.filter(p=>p.endsWith('.sql')).map(p=>fs.readFileSync(path.join(root,p),'utf8')).join('\n');
for(const token of ['create table public.players','create table public.parent_player_links','create table public.training_attendance','create table public.ai_character_jobs','create table public.player_health_records','create table public.orders','enable row level security','place_store_order']) if(!sql.toLowerCase().includes(token.toLowerCase())) throw new Error(`Schema check failed: ${token}`);
const jsx=fs.readFileSync(path.join(root,'src/main.jsx'),'utf8');
for(const role of ['player','parent','coach','admin']) if(!jsx.includes(`"${role}"`)) throw new Error(`Missing role navigation: ${role}`);
console.log(`Project structure check passed (${required.length} required files).`);
console.log('This is a structural check only; it does not replace a Vite build, SQL migration run, RLS test suite or device QA.');
