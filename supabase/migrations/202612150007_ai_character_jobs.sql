-- AI character generation jobs. Image files remain in the private player-private bucket.
create table if not exists public.ai_character_jobs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete cascade,
  source_photo_path text not null,
  result_path text,
  provider text not null default 'cloudflare-workers-ai',
  status text not null default 'processing'
    check (status in ('processing','generated','failed')),
  consent_confirmed_at timestamptz not null,
  guardian_consent_confirmed_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ai_character_jobs_player_created_idx
  on public.ai_character_jobs(player_id, created_at desc);

alter table public.ai_character_jobs enable row level security;
revoke all on public.ai_character_jobs from anon, authenticated;
grant all on public.ai_character_jobs to service_role;

comment on table public.ai_character_jobs is
  'Server-managed AI character generation jobs; source and result images are stored privately.';
