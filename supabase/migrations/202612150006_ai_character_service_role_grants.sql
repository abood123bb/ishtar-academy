-- Ensure trusted Edge Functions using the Supabase service-role key can access
-- the records required by AI character generation. RLS remains enabled; service_role
-- is a server-only credential and must never be exposed in the browser.
grant usage on schema public to service_role;
grant select, insert, update, delete
  on table public.profiles, public.players, public.parent_player_links, public.ai_character_jobs
  to service_role;
