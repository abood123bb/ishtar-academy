-- Allow each signed-in player to read only their own AI character job history.
-- The service role remains the only role allowed to create or update generation jobs.
grant select on table public.ai_character_jobs to authenticated;

drop policy if exists ai_character_jobs_read_own on public.ai_character_jobs;
create policy ai_character_jobs_read_own
  on public.ai_character_jobs
  for select
  to authenticated
  using (requested_by = auth.uid());
