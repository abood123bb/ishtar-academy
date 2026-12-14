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
