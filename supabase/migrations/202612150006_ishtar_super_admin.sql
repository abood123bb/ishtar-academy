-- ISHTAR: reserve the Ishtar username and make it the only super-admin identity.
-- Existing admins other than the reserved identity are downgraded to staff, preserving their admin-area access.

-- A player cannot claim the reserved username through public signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_username text;
begin
  requested_username := lower(coalesce(new.raw_user_meta_data->>'username',''));
  if requested_username = 'ishtar' then
    raise exception 'اسم المستخدم Ishtar محجوز للمدير العام.';
  end if;

  insert into public.profiles(
    id, phone, display_name, email, username, role, status
  )
  values (
    new.id,
    new.phone,
    coalesce(new.raw_user_meta_data->>'display_name',''),
    new.email,
    requested_username,
    'player',
    'approved'
  );
  return new;
end;
$$;

-- Ensure only the Ishtar identity retains the top-level admin role.
update public.profiles
   set role = 'staff'::public.app_role
 where role = 'admin'::public.app_role
   and lower(coalesce(username,'')) <> 'ishtar';

-- Protect role and reserved username changes from ordinary signed-in users.
create or replace function public.protect_ishtar_privileged_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_is_super_admin boolean := false;
begin
  if auth.uid() is not null then
    select exists (
      select 1 from public.profiles actor
      where actor.id = auth.uid()
        and lower(coalesce(actor.username,'')) = 'ishtar'
        and actor.role = 'admin'::public.app_role
    ) into actor_is_super_admin;

    if tg_op = 'UPDATE' and new.role is distinct from old.role and not actor_is_super_admin then
      raise exception 'تغيير الصلاحيات متاح للمدير العام فقط.';
    end if;

    if lower(coalesce(new.username,'')) = 'ishtar'
       and (tg_op = 'INSERT' or old.username is distinct from new.username)
       and not actor_is_super_admin then
      raise exception 'اسم المستخدم Ishtar محجوز للمدير العام.';
    end if;
  end if;

  if lower(coalesce(new.username,'')) = 'ishtar'
     and new.role <> 'admin'::public.app_role then
    raise exception 'اسم المستخدم Ishtar مخصص لحساب المدير العام.';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_ishtar_privileged_profile_fields on public.profiles;
create trigger protect_ishtar_privileged_profile_fields
before insert or update of role, username on public.profiles
for each row execute function public.protect_ishtar_privileged_profile_fields();

-- Only the Ishtar super-admin may grant or revoke staff access.
create or replace function public.ishtar_set_staff_access(
  target_username text,
  grant_access boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  actor_username text;
  target_id uuid;
  target_role public.app_role;
begin
  select lower(coalesce(username,'')) into actor_username
  from public.profiles
  where id = auth.uid()
    and role = 'admin'::public.app_role;

  if actor_username is distinct from 'ishtar' then
    raise exception 'هذه العملية متاحة للمدير العام Ishtar فقط.';
  end if;

  if lower(trim(coalesce(target_username,''))) = 'ishtar' then
    raise exception 'لا يمكن تغيير صلاحيات المدير العام.';
  end if;

  select id into target_id
  from public.profiles
  where lower(username) = lower(trim(target_username))
  for update;

  if target_id is null then
    raise exception 'اسم المستخدم غير موجود.';
  end if;

  update public.profiles
     set role = case when grant_access then 'staff'::public.app_role else 'player'::public.app_role end
   where id = target_id
     and role <> 'admin'::public.app_role
  returning role into target_role;

  if target_role is null then
    raise exception 'لا يمكن تعديل حساب مدير عام آخر.';
  end if;

  return jsonb_build_object(
    'username', lower(trim(target_username)),
    'role', target_role::text,
    'admin_access', grant_access
  );
end;
$$;

revoke all on function public.ishtar_set_staff_access(text, boolean) from public;
grant execute on function public.ishtar_set_staff_access(text, boolean) to authenticated;
