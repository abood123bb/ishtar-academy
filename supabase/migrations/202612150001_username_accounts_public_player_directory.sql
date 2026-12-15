-- ISHTAR: username accounts and safe public player directory
-- Apply once in Supabase SQL Editor after the existing academy schema.

alter table public.profiles
  add column if not exists username text;

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

-- Every self-service account is a player. The browser cannot choose a privileged role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id, phone, username, display_name, role)
  values (
    new.id,
    new.phone,
    lower(new.raw_user_meta_data->>'username'),
    coalesce(new.raw_user_meta_data->>'display_name', ''),
    'player'
  )
  on conflict (id) do update
    set username = excluded.username,
        display_name = excluded.display_name;
  return new;
end;
$$;

-- Search returns only public profile fields; never expose parent phone, email or private notes.
create or replace function public.search_public_players(search_text text)
returns table (
  player_id uuid,
  username text,
  display_name text,
  photo_path text,
  position text,
  team_name text,
  achievements_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    pr.username,
    p.full_name,
    p.photo_path,
    p.position,
    p.team_name,
    (select count(*) from public.player_achievements pa where pa.player_id = p.id)
  from public.players p
  join public.profiles pr on pr.id = p.profile_id
  where p.status = 'approved'
    and coalesce(pr.status::text, 'approved') = 'approved'
    and length(trim(coalesce(search_text, ''))) >= 2
    and (
      p.full_name ilike '%' || trim(search_text) || '%'
      or pr.username ilike '%' || trim(search_text) || '%'
    )
  order by p.full_name
  limit 25;
$$;

create or replace function public.get_public_player_profile(target_player_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'player_id', p.id,
    'username', pr.username,
    'display_name', p.full_name,
    'photo_path', p.photo_path,
    'position', p.position,
    'team_name', p.team_name,
    'jersey_number', p.jersey_number,
    'achievements', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', a.name,
        'description', a.description,
        'awarded_at', pa.awarded_at
      ) order by pa.awarded_at desc)
      from public.player_achievements pa
      join public.achievements a on a.id = pa.achievement_id
      where pa.player_id = p.id
    ), '[]'::jsonb)
  )
  from public.players p
  join public.profiles pr on pr.id = p.profile_id
  where p.id = target_player_id
    and p.status = 'approved'
    and pr.status = 'approved';
$$;

revoke all on function public.search_public_players(text) from public;
revoke all on function public.get_public_player_profile(uuid) from public;
grant execute on function public.search_public_players(text) to anon, authenticated;
grant execute on function public.get_public_player_profile(uuid) to anon, authenticated;
