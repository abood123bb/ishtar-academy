-- Allow each signed-in player to read only their own AI character job history.
-- The service role remains the only role allowed to create or update generation jobs.
grant select on table public.ai_character_jobs to authenticated;

drop policy if exists ai_character_jobs_read_own on public.ai_character_jobs;
create policy ai_character_jobs_read_own
  on public.ai_character_jobs
  for select
  to authenticated
  using (requested_by = auth.uid());

-- AI-generated files are uploaded by the trusted service role, so owner_id may
-- not be the player's UID. Restrict reads by the first folder in the object path.
drop policy if exists player_private_read_own_path on storage.objects;
create policy player_private_read_own_path
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'player-private'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
