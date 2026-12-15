-- ISHTAR: public player accounts enter immediately; admin approval is not required.
-- Keep role assignment server-side and always create public player profiles as approved.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(
    id, phone, display_name, email, username, role, status
  )
  values (
    new.id,
    new.phone,
    coalesce(new.raw_user_meta_data->>'display_name',''),
    new.email,
    lower(new.raw_user_meta_data->>'username'),
    'player',
    'approved'
  );
  return new;
end;
$$;

-- Existing player accounts that were waiting for manual approval are activated.
update public.profiles
   set status = 'approved'::public.record_status
 where role = 'player'::public.app_role
   and status = 'pending'::public.record_status;

update public.players p
   set status = 'approved'::public.record_status,
       joined_at = coalesce(p.joined_at, current_date)
  from public.profiles pr
 where p.profile_id = pr.id
   and pr.role = 'player'::public.app_role
   and p.status = 'pending'::public.record_status;

-- Public player directory can include every active player account immediately.
create or replace function public.search_public_players(search_text text)
returns table (
  player_id uuid,
  username text,
  display_name text,
  photo_path text,
  "position" text,
  team_name text,
  achievements_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, pr.username, p.full_name, p.photo_path, p.position, p.team_name,
    (select count(*) from public.player_achievements pa where pa.player_id=p.id)
  from public.players p
  join public.profiles pr on pr.id=p.profile_id
  where p.status='approved'::public.record_status
    and pr.status='approved'::public.record_status
    and length(trim(coalesce(search_text,''))) >= 2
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
    'player_id',p.id,
    'username',pr.username,
    'display_name',p.full_name,
    'photo_path',p.photo_path,
    'position',p.position,
    'team_name',p.team_name,
    'jersey_number',p.jersey_number,
    'achievements',coalesce((
      select jsonb_agg(jsonb_build_object(
        'name',a.name,
        'description',a.description,
        'awarded_at',pa.awarded_at
      ) order by pa.awarded_at desc)
      from public.player_achievements pa
      join public.achievements a on a.id=pa.achievement_id
      where pa.player_id=p.id and a.is_active
    ),'[]'::jsonb)
  )
  from public.players p
  join public.profiles pr on pr.id=p.profile_id
  where p.id=target_player_id
    and p.status='approved'::public.record_status
    and pr.status='approved'::public.record_status;
$$;

revoke all on function public.search_public_players(text) from public;
revoke all on function public.get_public_player_profile(uuid) from public;
grant execute on function public.search_public_players(text) to authenticated;
grant execute on function public.get_public_player_profile(uuid) to authenticated;
