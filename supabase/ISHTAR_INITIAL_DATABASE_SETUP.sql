-- ISHTAR ACADEMY: ordered initial database setup. Review before running.
-- Run once in Supabase Dashboard > SQL Editor. Do not rerun after successful application.


-- ===== BEGIN 202612120001_core.sql =====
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

-- ===== END 202612120001_core.sql =====


-- ===== BEGIN 202612120002_storage_and_security.sql =====
-- Private storage buckets. Public profile/academy branding assets are intentionally separate.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
 ('academy-public','academy-public',true,10485760,array['image/jpeg','image/png','image/webp']),
 ('player-private','player-private',false,15728640,array['image/jpeg','image/png','image/webp','video/mp4']),
 ('payment-proofs','payment-proofs',false,10485760,array['image/jpeg','image/png','application/pdf']),
 ('health-records','health-records',false,10485760,array['image/jpeg','image/png','application/pdf']),
 ('challenge-submissions','challenge-submissions',false,104857600,array['image/jpeg','image/png','video/mp4']),
 ('academy-videos','academy-videos',false,524288000,array['video/mp4','video/webm'])
on conflict(id) do nothing;

-- Staff can manage academy assets. Public branding assets may be read by everyone.
create policy academy_public_read on storage.objects for select using(bucket_id='academy-public');
create policy academy_public_staff_write on storage.objects for all using(bucket_id='academy-public' and public.is_staff_or_admin()) with check(bucket_id='academy-public' and public.is_staff_or_admin());

-- Private user media is never publicly readable. Access is granted by owner path or staff, with tighter buckets for health.
create policy player_private_read on storage.objects for select using(bucket_id='player-private' and (owner_id=auth.uid()::text or public.is_staff_or_admin()));
create policy player_private_upload on storage.objects for insert with check(bucket_id='player-private' and owner_id=auth.uid()::text);
create policy player_private_delete on storage.objects for delete using(bucket_id='player-private' and (owner_id=auth.uid()::text or public.is_staff_or_admin()));
create policy payment_proofs_read on storage.objects for select using(bucket_id='payment-proofs' and (owner_id=auth.uid()::text or public.is_staff_or_admin()));
create policy payment_proofs_upload on storage.objects for insert with check(bucket_id='payment-proofs' and owner_id=auth.uid()::text);
create policy payment_proofs_staff_delete on storage.objects for delete using(bucket_id='payment-proofs' and public.is_staff_or_admin());
create policy health_records_staff_read on storage.objects for select using(bucket_id='health-records' and public.is_staff_or_admin());
create policy health_records_staff_write on storage.objects for all using(bucket_id='health-records' and public.is_staff_or_admin()) with check(bucket_id='health-records' and public.is_staff_or_admin());
create policy challenge_media_read on storage.objects for select using(bucket_id='challenge-submissions' and (owner_id=auth.uid()::text or public.is_staff_or_admin()));
create policy challenge_media_upload on storage.objects for insert with check(bucket_id='challenge-submissions' and owner_id=auth.uid()::text);
create policy challenge_media_staff_delete on storage.objects for delete using(bucket_id='challenge-submissions' and public.is_staff_or_admin());
create policy academy_videos_read on storage.objects for select using(bucket_id='academy-videos' and public.is_staff_or_admin());
create policy academy_videos_staff_write on storage.objects for all using(bucket_id='academy-videos' and public.is_staff_or_admin()) with check(bucket_id='academy-videos' and public.is_staff_or_admin());

-- QR sessions are never directly readable by clients; only edge functions use the service role.
create policy qr_sessions_staff_read on public.qr_sessions for select using(public.is_staff_or_admin());
create policy qr_sessions_staff_insert on public.qr_sessions for insert with check(public.is_staff_or_admin());
create policy qr_sessions_staff_update on public.qr_sessions for update using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());

-- Coaches may only read/edit records for teams assigned to them. Admin/staff retain global access.
create policy coach_attendance_select on public.training_attendance for select using(
 exists(select 1 from public.training_sessions s join public.teams t on t.id=s.team_id where s.id=training_attendance.training_session_id and (s.coach_profile_id=auth.uid() or t.coach_profile_id=auth.uid()))
);
create policy coach_attendance_insert on public.training_attendance for insert with check(
 exists(select 1 from public.training_sessions s join public.teams t on t.id=s.team_id where s.id=training_attendance.training_session_id and (s.coach_profile_id=auth.uid() or t.coach_profile_id=auth.uid()))
);
create policy coach_attendance_update on public.training_attendance for update using(
 exists(select 1 from public.training_sessions s join public.teams t on t.id=s.team_id where s.id=training_attendance.training_session_id and (s.coach_profile_id=auth.uid() or t.coach_profile_id=auth.uid()))
) with check(
 exists(select 1 from public.training_sessions s join public.teams t on t.id=s.team_id where s.id=training_attendance.training_session_id and (s.coach_profile_id=auth.uid() or t.coach_profile_id=auth.uid()))
);
create policy coach_team_members_read on public.team_memberships for select using(exists(select 1 from public.teams t where t.id=team_memberships.team_id and t.coach_profile_id=auth.uid()));
create policy team_members_staff_manage on public.team_memberships for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy coach_profiles_read on public.coach_profiles for select using(profile_id=auth.uid() or public.is_staff_or_admin());
create policy coach_profiles_staff_manage on public.coach_profiles for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy coach_stats_read on public.match_player_stats for select using(exists(select 1 from public.matches m join public.teams t on t.id=m.team_id join public.team_memberships tm on tm.team_id=t.id where m.id=public.match_player_stats.match_id and tm.player_id=public.match_player_stats.player_id and t.coach_profile_id=auth.uid()));
create policy coach_stats_write on public.match_player_stats for all using(exists(select 1 from public.matches m join public.teams t on t.id=m.team_id join public.team_memberships tm on tm.team_id=t.id where m.id=public.match_player_stats.match_id and tm.player_id=public.match_player_stats.player_id and t.coach_profile_id=auth.uid())) with check(exists(select 1 from public.matches m join public.teams t on t.id=m.team_id join public.team_memberships tm on tm.team_id=t.id where m.id=public.match_player_stats.match_id and tm.player_id=public.match_player_stats.player_id and t.coach_profile_id=auth.uid()));

-- Parents may read their linked child's evaluations and subscriptions only when approved.
create policy parent_linked_eval_read on public.player_evaluations for select using(exists(select 1 from public.parent_player_links l where l.player_id=player_evaluations.player_id and l.parent_profile_id=auth.uid() and l.status='approved' and player_evaluations.visible_to_parent));
create policy parent_linked_subscriptions_read on public.subscriptions for select using(exists(select 1 from public.parent_player_links l where l.player_id=subscriptions.player_id and l.parent_profile_id=auth.uid() and l.status='approved'));
create policy parent_linked_payments_read on public.payments for select using(exists(select 1 from public.parent_player_links l where l.player_id=payments.player_id and l.parent_profile_id=auth.uid() and l.status='approved'));

-- Audit trail writes are performed only by trusted server-side functions/triggers.
revoke insert, update, delete on public.audit_logs from anon, authenticated;
revoke all on public.qr_sessions from anon, authenticated;

-- ===== END 202612120002_storage_and_security.sql =====


-- ===== BEGIN 202612120003_checkout_and_profile_guards.sql =====
-- Prevent self-service privilege/status escalation. Trusted service-role operations can still manage roles.
create or replace function public.guard_profile_privileges() returns trigger language plpgsql security definer set search_path=public as $$
begin
 if auth.role() <> 'service_role' and (new.role is distinct from old.role or new.status is distinct from old.status) then
   raise exception 'Role and account status can only be changed by trusted administration';
 end if;
 return new;
end $$;
create trigger profiles_guard_privileges before update on public.profiles for each row execute function public.guard_profile_privileges();

-- Checkout is performed transactionally on the server; clients cannot set totals or stock directly.
create or replace function public.place_store_order(
 p_items jsonb, p_fulfillment_method text default 'pickup', p_address text default null, p_notes text default null
) returns uuid language plpgsql security definer set search_path=public as $$
declare
 v_order_id uuid; v_item jsonb; v_variant public.product_variants%rowtype; v_qty int;
 v_subtotal numeric(12,2):=0; v_line numeric(12,2); v_order_no text;
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then raise exception 'At least one item is required'; end if;
 if jsonb_array_length(p_items)>30 then raise exception 'Too many line items'; end if;
 for v_item in select * from jsonb_array_elements(p_items) loop
   v_qty := (v_item->>'quantity')::int;
   if v_qty < 1 or v_qty > 20 then raise exception 'Invalid quantity'; end if;
   select * into v_variant from public.product_variants where id=(v_item->>'variant_id')::uuid and is_active for update;
   if not found then raise exception 'Product variant unavailable'; end if;
   if v_variant.stock_qty < v_qty then raise exception 'Insufficient stock for %',v_variant.sku; end if;
   v_line := v_variant.price * v_qty; v_subtotal := v_subtotal + v_line;
 end loop;
 v_order_no := 'ISH-' || upper(substr(encode(gen_random_bytes(6),'hex'),1,10));
 insert into public.orders(profile_id,order_no,status,subtotal,total,fulfillment_method,address,notes)
 values(auth.uid(),v_order_no,'pending',v_subtotal,v_subtotal,p_fulfillment_method,p_address,p_notes) returning id into v_order_id;
 for v_item in select * from jsonb_array_elements(p_items) loop
   v_qty := (v_item->>'quantity')::int;
   select * into v_variant from public.product_variants where id=(v_item->>'variant_id')::uuid and is_active for update;
   if v_variant.stock_qty < v_qty then raise exception 'Insufficient stock'; end if;
   insert into public.order_items(order_id,variant_id,quantity,unit_price,total) values(v_order_id,v_variant.id,v_qty,v_variant.price,v_variant.price*v_qty);
   update public.product_variants set stock_qty=stock_qty-v_qty where id=v_variant.id;
   insert into public.inventory_movements(variant_id,movement_type,quantity,reference,note,created_by)
   values(v_variant.id,'sale',-v_qty,v_order_no,'Store checkout',auth.uid());
 end loop;
 return v_order_id;
end $$;
revoke insert,update,delete on public.orders from anon,authenticated;
revoke insert,update,delete on public.order_items from anon,authenticated;
revoke all on function public.place_store_order(jsonb,text,text,text) from public,anon;
grant execute on function public.place_store_order(jsonb,text,text,text) to authenticated;

-- A payment proof can only be attached to a payment belonging to the uploader or their approved child.
drop policy if exists payment_proofs_insert on public.payment_proofs;
create policy payment_proofs_insert on public.payment_proofs for insert with check(
 uploaded_by=auth.uid() and exists(select 1 from public.payments p where p.id=payment_id and public.can_access_player(p.player_id))
);

-- ===== END 202612120003_checkout_and_profile_guards.sql =====


-- ===== BEGIN 202612120004_coach_scope_and_messaging.sql =====
-- Restrict coaches to players assigned through a currently active team membership.
drop policy if exists trial_eval_staff_write on public.trial_evaluations;
create policy trial_eval_staff_write on public.trial_evaluations for all using(
 public.is_staff_or_admin() or (coach_profile_id=auth.uid() and exists(
   select 1 from public.trial_bookings b join public.training_sessions s on s.id=b.training_session_id
   join public.teams t on t.id=s.team_id where b.id=booking_id and (s.coach_profile_id=auth.uid() or t.coach_profile_id=auth.uid())
 ))
) with check(
 public.is_staff_or_admin() or (coach_profile_id=auth.uid() and exists(
   select 1 from public.trial_bookings b join public.training_sessions s on s.id=b.training_session_id
   join public.teams t on t.id=s.team_id where b.id=booking_id and (s.coach_profile_id=auth.uid() or t.coach_profile_id=auth.uid())
 ))
);
drop policy if exists evaluations_staff_manage on public.player_evaluations;
create policy evaluations_staff_manage on public.player_evaluations for all using(
 public.is_staff_or_admin() or (coach_profile_id=auth.uid() and exists(
   select 1 from public.team_memberships tm join public.teams t on t.id=tm.team_id
   where tm.player_id=player_evaluations.player_id and tm.ended_at is null and t.coach_profile_id=auth.uid()
 ))
) with check(
 public.is_staff_or_admin() or (coach_profile_id=auth.uid() and exists(
   select 1 from public.team_memberships tm join public.teams t on t.id=tm.team_id
   where tm.player_id=player_evaluations.player_id and tm.ended_at is null and t.coach_profile_id=auth.uid()
 ))
);

create policy evaluation_scores_read_scoped on public.player_evaluation_scores for select using(exists(
 select 1 from public.player_evaluations e where e.id=evaluation_id and public.can_access_player(e.player_id)
));
create policy evaluation_scores_staff_write on public.player_evaluation_scores for all using(public.is_staff_or_admin()) with check(public.is_staff_or_admin());
create policy evaluation_scores_coach_write on public.player_evaluation_scores for all using(exists(
 select 1 from public.player_evaluations e join public.team_memberships tm on tm.player_id=e.player_id and tm.ended_at is null
 join public.teams t on t.id=tm.team_id where e.id=evaluation_id and e.coach_profile_id=auth.uid() and t.coach_profile_id=auth.uid()
)) with check(exists(
 select 1 from public.player_evaluations e join public.team_memberships tm on tm.player_id=e.player_id and tm.ended_at is null
 join public.teams t on t.id=tm.team_id where e.id=evaluation_id and e.coach_profile_id=auth.uid() and t.coach_profile_id=auth.uid()
));

-- Automatically add the creator to a newly opened conversation.
create or replace function public.add_conversation_creator() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.conversation_participants(conversation_id,profile_id) values(new.id,new.created_by) on conflict do nothing;
 return new;
end $$;
create trigger conversation_creator_participant after insert on public.conversations for each row execute function public.add_conversation_creator();
create policy participants_insert_self_creator on public.conversation_participants for insert with check(profile_id=auth.uid() and exists(select 1 from public.conversations c where c.id=conversation_id and c.created_by=auth.uid()));

-- Coaches can see only their assigned team records; all other users remain subject to the existing scoped policies.
create policy coach_sessions_read on public.training_sessions for select using(coach_profile_id=auth.uid() or exists(select 1 from public.teams t where t.id=team_id and t.coach_profile_id=auth.uid()));
create policy coach_matches_read on public.matches for select using(exists(select 1 from public.teams t where t.id=team_id and t.coach_profile_id=auth.uid()));

-- ===== END 202612120004_coach_scope_and_messaging.sql =====


-- ===== BEGIN 202612120005_sensitive_write_guards.sql =====
-- New player self-registration must remain pending until reviewed by the academy.
drop policy if exists players_insert_self on public.players;
create policy players_insert_self on public.players for insert with check(
 (profile_id=auth.uid() and status='pending') or public.is_staff_or_admin()
);

-- AI jobs are created only through the consent-checking Edge Function using the service role.
revoke insert,update,delete on public.ai_character_jobs from anon,authenticated;

-- QR session tokens and attendance writes are handled by trusted Edge Functions/staff workflows.
revoke insert,update,delete on public.qr_sessions from anon,authenticated;

-- Sensitive health data must never be directly inserted by an ordinary authenticated client.

-- Prevent client-side role/profile escalation via direct profile creation.
revoke insert,delete on public.profiles from anon,authenticated;

-- ===== END 202612120005_sensitive_write_guards.sql =====
