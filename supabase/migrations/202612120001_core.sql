-- ISHTAR FOOTBALL ACADEMY — initial production schema
-- Apply with Supabase CLI after reviewing environment-specific settings.
create extension if not exists pgcrypto;
create type public.app_role as enum ('player','parent','coach','staff','admin');
create type public.record_status as enum ('pending','approved','rejected','suspended','archived');
create type public.attendance_status as enum ('present','late','absent','excused');
create type public.payment_status as enum ('pending','verified','rejected','refunded','partial');
create type public.booking_status as enum ('requested','confirmed','attended','evaluated','accepted','declined','cancelled');

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 phone text unique, display_name text not null default '', email text,
 preferred_language text not null default 'ar' check (preferred_language in ('ar','en')),
 role public.app_role not null default 'player', status public.record_status not null default 'pending',
 avatar_path text, must_change_password boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.branches (
 id uuid primary key default gen_random_uuid(), name text not null, address text, phone text,
 is_active boolean not null default true, created_at timestamptz not null default now()
);
create table public.age_categories (
 id uuid primary key default gen_random_uuid(), branch_id uuid references public.branches(id),
 name text not null, birth_year_from int, birth_year_to int, min_age int, max_age int,
 is_active boolean not null default true, sort_order int not null default 0,
 check (birth_year_from is null or birth_year_to is null or birth_year_from <= birth_year_to)
);
create table public.players (
 id uuid primary key default gen_random_uuid(), profile_id uuid unique references public.profiles(id) on delete set null,
 branch_id uuid references public.branches(id), category_id uuid references public.age_categories(id),
 player_code text unique, full_name text not null, birth_date date, position text, preferred_foot text,
 team_name text, jersey_number int, photo_path text, emergency_contact_name text, emergency_contact_phone text,
 status public.record_status not null default 'pending', joined_at date, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.parent_player_links (
 id uuid primary key default gen_random_uuid(), parent_profile_id uuid not null references public.profiles(id) on delete cascade,
 player_id uuid not null references public.players(id) on delete cascade, status public.record_status not null default 'pending',
 relationship text, verified_by uuid references public.profiles(id), verified_at timestamptz,
 unique(parent_profile_id,player_id)
);
create table public.coach_profiles (
 profile_id uuid primary key references public.profiles(id) on delete cascade,
 branch_id uuid references public.branches(id), bio text, specialties text[] not null default '{}', is_active boolean not null default true
);
create table public.teams (
 id uuid primary key default gen_random_uuid(), branch_id uuid references public.branches(id), category_id uuid references public.age_categories(id),
 name text not null, coach_profile_id uuid references public.profiles(id), is_active boolean not null default true, created_at timestamptz not null default now()
);
create table public.team_memberships (
 id uuid primary key default gen_random_uuid(), team_id uuid not null references public.teams(id) on delete cascade,
 player_id uuid not null references public.players(id) on delete cascade, started_at date not null default current_date,
 ended_at date, unique(team_id,player_id,started_at)
);
create table public.training_sessions (
 id uuid primary key default gen_random_uuid(), branch_id uuid references public.branches(id), team_id uuid references public.teams(id),
 coach_profile_id uuid references public.profiles(id), title text not null, description text,
 starts_at timestamptz not null, ends_at timestamptz not null, location text, capacity int,
 is_trial boolean not null default false, is_published boolean not null default true,
 created_by uuid references public.profiles(id), created_at timestamptz not null default now(), check(ends_at > starts_at)
);
create table public.qr_sessions (
 id uuid primary key default gen_random_uuid(), training_session_id uuid not null references public.training_sessions(id) on delete cascade,
 token_hash text not null unique, expires_at timestamptz not null, revoked_at timestamptz,
 created_by uuid not null references public.profiles(id), created_at timestamptz not null default now()
);
create table public.training_attendance (
 id uuid primary key default gen_random_uuid(), training_session_id uuid not null references public.training_sessions(id) on delete cascade,
 player_id uuid not null references public.players(id) on delete cascade, status public.attendance_status not null,
 recorded_by uuid references public.profiles(id), qr_session_id uuid references public.qr_sessions(id), recorded_at timestamptz not null default now(),
 note text, unique(training_session_id,player_id)
);
create table public.trial_bookings (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
 training_session_id uuid not null references public.training_sessions(id), parent_profile_id uuid references public.profiles(id),
 status public.booking_status not null default 'requested', notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.trial_evaluations (
 id uuid primary key default gen_random_uuid(), booking_id uuid not null references public.trial_bookings(id) on delete cascade,
 coach_profile_id uuid not null references public.profiles(id), score numeric(4,2) check(score between 0 and 10), strengths text, development_areas text, recommendation text, created_at timestamptz not null default now()
);
create table public.admissions (
 id uuid primary key default gen_random_uuid(), booking_id uuid unique not null references public.trial_bookings(id),
 decision public.record_status not null, decided_by uuid not null references public.profiles(id), decided_at timestamptz not null default now(), notes text
);
create table public.evaluation_metrics (
 id uuid primary key default gen_random_uuid(), name text not null unique, description text, max_score numeric(5,2) not null default 10, sort_order int not null default 0
);
create table public.player_evaluations (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
 coach_profile_id uuid not null references public.profiles(id), evaluated_at timestamptz not null default now(), overall_score numeric(4,2), notes text, visible_to_parent boolean not null default true
);
create table public.player_evaluation_scores (
 id uuid primary key default gen_random_uuid(), evaluation_id uuid not null references public.player_evaluations(id) on delete cascade,
 metric_id uuid not null references public.evaluation_metrics(id), score numeric(5,2) not null, note text, unique(evaluation_id,metric_id)
);
create table public.matches (
 id uuid primary key default gen_random_uuid(), branch_id uuid references public.branches(id), team_id uuid references public.teams(id),
 opponent text not null, competition text, venue text, starts_at timestamptz not null, home_score int, away_score int,
 status text not null default 'scheduled', notes text, created_at timestamptz not null default now()
);
create table public.match_player_stats (
 id uuid primary key default gen_random_uuid(), match_id uuid not null references public.matches(id) on delete cascade,
 player_id uuid not null references public.players(id) on delete cascade, minutes_played int default 0,
 goals int default 0, assists int default 0, yellow_cards int default 0, red_cards int default 0, rating numeric(4,2), notes text, unique(match_id,player_id)
);
create table public.achievements (
 id uuid primary key default gen_random_uuid(), name text not null, description text, icon_key text, criteria jsonb not null default '{}', is_active boolean not null default true
);
create table public.player_achievements (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
 achievement_id uuid not null references public.achievements(id), awarded_by uuid references public.profiles(id), awarded_at timestamptz not null default now(), evidence text, unique(player_id,achievement_id)
);
create table public.skill_challenges (
 id uuid primary key default gen_random_uuid(), title text not null, description text, category_id uuid references public.age_categories(id),
 starts_at timestamptz, ends_at timestamptz, instructions text, is_published boolean not null default false, created_by uuid references public.profiles(id)
);
create table public.challenge_submissions (
 id uuid primary key default gen_random_uuid(), challenge_id uuid not null references public.skill_challenges(id) on delete cascade,
 player_id uuid not null references public.players(id) on delete cascade, media_path text, notes text,
 review_status public.record_status not null default 'pending', reviewed_by uuid references public.profiles(id), review_note text, submitted_at timestamptz not null default now()
);
create table public.video_categories (id uuid primary key default gen_random_uuid(), name text not null unique, sort_order int not null default 0);
create table public.training_videos (
 id uuid primary key default gen_random_uuid(), category_id uuid references public.video_categories(id), title text not null, description text,
 media_path text, external_url text, age_category_id uuid references public.age_categories(id), level text, is_published boolean not null default false, created_by uuid references public.profiles(id)
);
create table public.subscription_plans (
 id uuid primary key default gen_random_uuid(), name text not null, branch_id uuid references public.branches(id), amount numeric(12,2) not null check(amount>=0), currency text not null default 'IQD',
 duration_days int not null, description text, is_active boolean not null default true
);
create table public.subscriptions (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
 plan_id uuid references public.subscription_plans(id), starts_on date not null, ends_on date not null,
 amount_due numeric(12,2) not null default 0, discount_amount numeric(12,2) not null default 0, status text not null default 'active', notes text, check(ends_on>=starts_on)
);
create table public.payments (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id), subscription_id uuid references public.subscriptions(id),
 amount numeric(12,2) not null check(amount>0), currency text not null default 'IQD', method text not null check(method in ('cash','bank_transfer','online')),
 status public.payment_status not null default 'pending', paid_at timestamptz, verified_by uuid references public.profiles(id), verified_at timestamptz, reference_no text, notes text, created_at timestamptz not null default now()
);
create table public.payment_proofs (
 id uuid primary key default gen_random_uuid(), payment_id uuid not null references public.payments(id) on delete cascade,
 storage_path text not null, uploaded_by uuid not null references public.profiles(id), created_at timestamptz not null default now()
);
create table public.expenses (
 id uuid primary key default gen_random_uuid(), branch_id uuid references public.branches(id), category text not null, description text,
 amount numeric(12,2) not null check(amount>0), currency text not null default 'IQD', spent_at date not null default current_date,
 receipt_path text, created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table public.products (
 id uuid primary key default gen_random_uuid(), name text not null, description text, category text, image_path text, is_active boolean not null default true, created_at timestamptz not null default now()
);
create table public.product_variants (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 sku text unique, size text, color text, barcode text unique, price numeric(12,2) not null check(price>=0), cost numeric(12,2), stock_qty int not null default 0, is_active boolean not null default true
);
create table public.inventory_movements (
 id uuid primary key default gen_random_uuid(), variant_id uuid not null references public.product_variants(id), movement_type text not null check(movement_type in ('purchase','sale','return','adjustment')),
 quantity int not null check(quantity<>0), reference text, note text, created_by uuid references public.profiles(id), created_at timestamptz not null default now()
);
create table public.orders (
 id uuid primary key default gen_random_uuid(), profile_id uuid references public.profiles(id), player_id uuid references public.players(id),
 order_no text unique, status text not null default 'pending', subtotal numeric(12,2) not null default 0, discount numeric(12,2) not null default 0,
 total numeric(12,2) not null default 0, currency text not null default 'IQD', fulfillment_method text, address text, notes text, created_at timestamptz not null default now()
);
create table public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 variant_id uuid not null references public.product_variants(id), quantity int not null check(quantity>0), unit_price numeric(12,2) not null, total numeric(12,2) not null
);
create table public.conversations (
 id uuid primary key default gen_random_uuid(), subject text not null, created_by uuid not null references public.profiles(id), player_id uuid references public.players(id), status text not null default 'open', created_at timestamptz not null default now()
);
create table public.conversation_participants (
 conversation_id uuid not null references public.conversations(id) on delete cascade, profile_id uuid not null references public.profiles(id) on delete cascade, primary key(conversation_id,profile_id)
);
create table public.messages (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_profile_id uuid not null references public.profiles(id), body text not null, attachment_path text, created_at timestamptz not null default now(), read_at timestamptz
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), profile_id uuid not null references public.profiles(id) on delete cascade,
 title text not null, body text not null, kind text, data jsonb not null default '{}', read_at timestamptz, created_at timestamptz not null default now()
);
create table public.player_health_records (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
 record_type text not null, details jsonb not null default '{}', storage_path text, recorded_by uuid references public.profiles(id),
 consent_confirmed_at timestamptz, created_at timestamptz not null default now()
);
create table public.ai_character_jobs (
 id uuid primary key default gen_random_uuid(), player_id uuid not null references public.players(id) on delete cascade,
 requested_by uuid not null references public.profiles(id), source_photo_path text not null, result_path text,
 consent_confirmed_at timestamptz not null, guardian_consent_confirmed_at timestamptz,
 provider text, status text not null default 'queued', approved_at timestamptz, created_at timestamptz not null default now()
);
create table public.app_settings (key text primary key, value jsonb not null default '{}', updated_by uuid references public.profiles(id), updated_at timestamptz not null default now());
create table public.audit_logs (
 id bigint generated always as identity primary key, actor_profile_id uuid references public.profiles(id), action text not null,
 entity_table text not null, entity_id text, metadata jsonb not null default '{}', created_at timestamptz not null default now()
);

-- Role helpers. SECURITY DEFINER functions read the authoritative profile role, never browser-provided claims.
create or replace function public.current_app_role() returns public.app_role language sql stable security definer set search_path=public as $$ select role from public.profiles where id=auth.uid() $$;
create or replace function public.is_staff_or_admin() returns boolean language sql stable security definer set search_path=public as $$ select coalesce(public.current_app_role() in ('staff','admin'),false) $$;
create or replace function public.can_access_player(pid uuid) returns boolean language sql stable security definer set search_path=public as $$
 select public.is_staff_or_admin() or exists(select 1 from public.players p where p.id=pid and p.profile_id=auth.uid())
 or exists(select 1 from public.parent_player_links l where l.player_id=pid and l.parent_profile_id=auth.uid() and l.status='approved')
 or exists(select 1 from public.players p join public.teams t on t.id in (select tm.team_id from public.team_memberships tm where tm.player_id=p.id and tm.ended_at is null) where p.id=pid and t.coach_profile_id=auth.uid())
$$;

-- Enable RLS on every application table.
do $$ declare r record; begin for r in select tablename from pg_tables where schemaname='public' loop execute format('alter table public.%I enable row level security',r.tablename); end loop; end $$;

-- Profile visibility and updates. Users cannot promote themselves or change role/status.
create policy profiles_read_self_staff on public.profiles for select using(id=auth.uid() or public.is_staff_or_admin());
create policy profiles_update_self on public.profiles for update using(id=auth.uid()) with check(id=auth.uid() and role=public.current_app_role());
create policy profiles_staff_all on public.profiles for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());

-- Staff-managed reference data.
create policy branches_read on public.branches for select using(is_active or public.is_staff_or_admin());
create policy branches_staff on public.branches for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy categories_read on public.age_categories for select using(is_active or public.is_staff_or_admin());
create policy categories_staff on public.age_categories for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy players_read_scoped on public.players for select using(public.can_access_player(id));
create policy players_insert_self on public.players for insert with check(profile_id=auth.uid() or public.is_staff_or_admin());
create policy players_update_staff on public.players for update using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy links_read_scoped on public.parent_player_links for select using(parent_profile_id=auth.uid() or public.can_access_player(player_id));
create policy links_parent_request on public.parent_player_links for insert with check(parent_profile_id=auth.uid() and status='pending');
create policy links_staff_manage on public.parent_player_links for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());

-- Operational records: staff/assigned coach/player/approved parent access.
create policy teams_read_scoped on public.teams for select using(public.is_staff_or_admin() or coach_profile_id=auth.uid() or exists(select 1 from public.team_memberships tm join public.players p on p.id=tm.player_id where tm.team_id=id and public.can_access_player(p.id)));
create policy teams_staff_manage on public.teams for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy sessions_read_scoped on public.training_sessions for select using(is_published and (public.is_staff_or_admin() or coach_profile_id=auth.uid() or exists(select 1 from public.team_memberships tm join public.players p on p.id=tm.player_id where tm.team_id=training_sessions.team_id and public.can_access_player(p.id))));
create policy sessions_staff_manage on public.training_sessions for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy attendance_read_scoped on public.training_attendance for select using(public.can_access_player(player_id));
create policy attendance_staff_manage on public.training_attendance for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy bookings_read_scoped on public.trial_bookings for select using(public.can_access_player(player_id));
create policy bookings_insert_scoped on public.trial_bookings for insert with check(public.can_access_player(player_id));
create policy bookings_staff_manage on public.trial_bookings for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy trial_eval_staff_read on public.trial_evaluations for select using(public.is_staff_or_admin() or coach_profile_id=auth.uid());
create policy trial_eval_staff_write on public.trial_evaluations for all using(public.is_staff_or_admin() or coach_profile_id=auth.uid()) with check(public.is_staff_or_admin() or coach_profile_id=auth.uid());
create policy admissions_staff_only on public.admissions for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy eval_metrics_read on public.evaluation_metrics for select using(true);
create policy eval_metrics_staff on public.evaluation_metrics for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy evaluations_read_scoped on public.player_evaluations for select using(public.can_access_player(player_id));
create policy evaluations_staff_manage on public.player_evaluations for all using(public.is_staff_or_admin() or coach_profile_id=auth.uid()) with check(public.is_staff_or_admin() or coach_profile_id=auth.uid());
create policy matches_read on public.matches for select using(true);
create policy matches_staff_manage on public.matches for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy match_stats_read on public.match_player_stats for select using(public.can_access_player(player_id));
create policy match_stats_staff on public.match_player_stats for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy achievements_read on public.achievements for select using(is_active or public.is_staff_or_admin());
create policy achievements_staff on public.achievements for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy player_achievements_read on public.player_achievements for select using(public.can_access_player(player_id));
create policy player_achievements_staff on public.player_achievements for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy challenges_read on public.skill_challenges for select using(is_published or public.is_staff_or_admin());
create policy challenges_staff on public.skill_challenges for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy submissions_read on public.challenge_submissions for select using(public.can_access_player(player_id));
create policy submissions_insert on public.challenge_submissions for insert with check(public.can_access_player(player_id));
create policy submissions_staff on public.challenge_submissions for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy video_categories_read on public.video_categories for select using(true);
create policy video_categories_staff on public.video_categories for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy videos_read on public.training_videos for select using(is_published or public.is_staff_or_admin());
create policy videos_staff on public.training_videos for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());

-- Finance, store and private records.
create policy plans_read on public.subscription_plans for select using(is_active or public.is_staff_or_admin());
create policy plans_staff on public.subscription_plans for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy subscriptions_read on public.subscriptions for select using(public.can_access_player(player_id));
create policy subscriptions_staff on public.subscriptions for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy payments_read on public.payments for select using(public.can_access_player(player_id));
create policy payments_staff on public.payments for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy payment_proofs_read on public.payment_proofs for select using(uploaded_by=auth.uid() or public.is_staff_or_admin());
create policy payment_proofs_insert on public.payment_proofs for insert with check(uploaded_by=auth.uid());
create policy expenses_staff on public.expenses for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy products_read on public.products for select using(is_active or public.is_staff_or_admin());
create policy products_staff on public.products for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy variants_read on public.product_variants for select using(is_active or public.is_staff_or_admin());
create policy variants_staff on public.product_variants for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy inventory_staff on public.inventory_movements for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy orders_read on public.orders for select using(profile_id=auth.uid() or public.is_staff_or_admin());
create policy orders_insert on public.orders for insert with check(profile_id=auth.uid());
create policy orders_staff_update on public.orders for update using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy order_items_read on public.order_items for select using(exists(select 1 from public.orders o where o.id=order_id and (o.profile_id=auth.uid() or public.is_staff_or_admin())));
create policy order_items_insert on public.order_items for insert with check(exists(select 1 from public.orders o where o.id=order_id and o.profile_id=auth.uid()));

-- Messaging, notifications, sensitive health and AI consent.
create policy conversations_read_participants on public.conversations for select using(created_by=auth.uid() or exists(select 1 from public.conversation_participants cp where cp.conversation_id=id and cp.profile_id=auth.uid()) or public.is_staff_or_admin());
create policy conversations_insert_self on public.conversations for insert with check(created_by=auth.uid());
create policy conversations_staff_update on public.conversations for update using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy participants_read on public.conversation_participants for select using(profile_id=auth.uid() or public.is_staff_or_admin());
create policy participants_staff on public.conversation_participants for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy messages_read_participants on public.messages for select using(exists(select 1 from public.conversation_participants cp where cp.conversation_id=conversation_id and cp.profile_id=auth.uid()) or public.is_staff_or_admin());
create policy messages_insert_participants on public.messages for insert with check(sender_profile_id=auth.uid() and exists(select 1 from public.conversation_participants cp where cp.conversation_id=conversation_id and cp.profile_id=auth.uid()));
create policy messages_staff_manage on public.messages for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy notifications_self on public.notifications for select using(profile_id=auth.uid() or public.is_staff_or_admin());
create policy notifications_update_self on public.notifications for update using(profile_id=auth.uid()) with check(profile_id=auth.uid());
create policy notifications_staff_insert on public.notifications for insert with check(public.is_staff_or_admin());
create policy health_staff_only on public.player_health_records for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy ai_jobs_scoped_read on public.ai_character_jobs for select using(requested_by=auth.uid() or public.can_access_player(player_id));
create policy ai_jobs_insert_scoped on public.ai_character_jobs for insert with check(requested_by=auth.uid() and consent_confirmed_at is not null and (guardian_consent_confirmed_at is not null or not exists(select 1 from public.parent_player_links l where l.player_id=ai_character_jobs.player_id and l.status='approved')));
create policy ai_jobs_staff_manage on public.ai_character_jobs for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy settings_read on public.app_settings for select using(true);
create policy settings_staff on public.app_settings for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy audit_staff_read on public.audit_logs for select using(public.is_staff_or_admin());

-- Updated timestamps.
create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
create trigger profiles_updated before update on public.profiles for each row execute function public.set_updated_at();
create trigger players_updated before update on public.players for each row execute function public.set_updated_at();
create trigger trial_bookings_updated before update on public.trial_bookings for each row execute function public.set_updated_at();

-- Create a minimal profile on signup. Role is always player; staff roles are assigned out-of-band by trusted admin.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into public.profiles(id,phone,display_name,role) values(new.id,new.phone,coalesce(new.raw_user_meta_data->>'display_name',''),'player'); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

-- Indexes for common scoped queries.
create index players_profile_idx on public.players(profile_id);
create index parent_links_parent_idx on public.parent_player_links(parent_profile_id,status);
create index parent_links_player_idx on public.parent_player_links(player_id,status);
create index attendance_player_date_idx on public.training_attendance(player_id,recorded_at desc);
create index sessions_start_idx on public.training_sessions(starts_at);
create index notifications_profile_date_idx on public.notifications(profile_id,created_at desc);
create index messages_conversation_date_idx on public.messages(conversation_id,created_at);
create index payments_player_date_idx on public.payments(player_id,created_at desc);
create index orders_profile_date_idx on public.orders(profile_id,created_at desc);
