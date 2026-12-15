-- Allow signed-in clients to access profiles subject to the existing RLS policies.
-- RLS still limits reads to the user's own profile or staff, and updates to the user's own profile.
grant select, update on table public.profiles to authenticated;
