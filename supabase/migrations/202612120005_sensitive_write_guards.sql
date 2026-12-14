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
