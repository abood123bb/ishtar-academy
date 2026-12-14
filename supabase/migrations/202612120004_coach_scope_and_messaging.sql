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
