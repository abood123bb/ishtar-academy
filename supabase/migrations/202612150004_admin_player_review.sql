-- ISHTAR admin player-review workflow.
-- Only existing staff/admin accounts may approve or reject player registrations.
create or replace function public.admin_review_player_registration(
  target_player_id uuid,
  decision public.record_status
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  target_profile_id uuid;
  target_name text;
begin
  if not public.is_staff_or_admin() then
    raise exception 'غير مصرح: هذه العملية خاصة بإدارة الأكاديمية';
  end if;

  if decision not in ('approved'::public.record_status, 'rejected'::public.record_status) then
    raise exception 'قرار المراجعة غير صالح';
  end if;

  select profile_id, full_name
    into target_profile_id, target_name
  from public.players
  where id = target_player_id
  for update;

  if not found then
    raise exception 'اللاعب غير موجود';
  end if;

  update public.players
     set status = decision,
         joined_at = case when decision = 'approved'::public.record_status then coalesce(joined_at, current_date) else joined_at end
   where id = target_player_id;

  if target_profile_id is not null then
    update public.profiles
       set status = decision
     where id = target_profile_id;
  end if;

  insert into public.audit_logs(actor_profile_id, action, entity_table, entity_id, metadata)
  values (
    auth.uid(),
    case when decision = 'approved'::public.record_status then 'player_registration_approved' else 'player_registration_rejected' end,
    'players',
    target_player_id::text,
    jsonb_build_object('player_name', target_name, 'decision', decision::text)
  );

  return jsonb_build_object(
    'player_id', target_player_id,
    'profile_id', target_profile_id,
    'player_name', target_name,
    'status', decision::text
  );
end;
$$;

revoke all on function public.admin_review_player_registration(uuid, public.record_status) from public;
grant execute on function public.admin_review_player_registration(uuid, public.record_status) to authenticated;
