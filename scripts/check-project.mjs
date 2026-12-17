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
  'docs/FEATURE-CHECKLIST.md','.env.example','src/components/PhotoToAvatarBuilder.jsx','src/components/StaticAvatarViewer.jsx','docs/avatar-pipeline-research.md'
];
const missing = required.filter(p=>!fs.existsSync(path.join(root,p)));
if(missing.length){console.error('Missing required project files:',missing.join(', '));process.exit(1)}
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
if(!pkg.dependencies?.react || !pkg.dependencies?.['@supabase/supabase-js']) throw new Error('Missing core dependencies');
for(const dependency of ['three','@mediapipe/tasks-vision','delaunator']) if(!pkg.dependencies?.[dependency]) throw new Error(`Missing avatar dependency: ${dependency}`);
const avatar=fs.readFileSync(path.join(root,'src/components/PhotoToAvatarBuilder.jsx'),'utf8');
for(const token of ['FaceLandmarker','PoseLandmarker','Delaunator','GLTFExporter','GLTFLoader','OrbitControls','ISHTAR_Maroon_Jersey','faceTask?.close()','poseTask?.close()','finally']) if(!avatar.includes(token)) throw new Error(`Avatar builder check failed: ${token}`);
const viewer=fs.readFileSync(path.join(root,'src/components/StaticAvatarViewer.jsx'),'utf8');
for(const token of ['GLTFLoader','OrbitControls','MAX_GLB_BYTES','Animation clips are intentionally ignored']) if(!viewer.includes(token)) throw new Error(`Static viewer check failed: ${token}`);
const sql=required.filter(p=>p.endsWith('.sql')).map(p=>fs.readFileSync(path.join(root,p),'utf8')).join('\n');
for(const token of ['create table public.players','create table public.parent_player_links','create table public.training_attendance','create table public.ai_character_jobs','create table public.player_health_records','create table public.orders','enable row level security','place_store_order']) if(!sql.toLowerCase().includes(token.toLowerCase())) throw new Error(`Schema check failed: ${token}`);
const jsx=fs.readFileSync(path.join(root,'src/main.jsx'),'utf8');
for(const role of ['player','parent','coach','admin']) if(!jsx.includes(`"${role}"`)) throw new Error(`Missing role navigation: ${role}`);
console.log(`Project structure check passed (${required.length} required files).`);
console.log('This is a structural check only; it does not replace a Vite build, SQL migration run, RLS test suite or device QA.');
