# Database implementation plan

Recommended entities for the production backend:

- profiles (auth user, role, phone, preferred language)
- players (profile, player_code, birth_date, category_id, team_id, coach_id)
- parents (profile)
- parent_player_links (parent_id, player_id, status, verified_at)
- branches, age_categories, teams, team_memberships
- coaches, coach_team_assignments
- training_sessions, training_attendance, qr_sessions
- trial_bookings, trial_evaluations, admissions
- player_evaluations, evaluation_metrics
- matches, match_player_stats
- achievements, player_achievements
- skill_challenges, challenge_submissions
- training_videos, video_categories
- subscriptions, subscription_plans, payments, payment_proofs, expenses
- products, product_variants, inventory_movements, orders, order_items
- conversations, messages, notifications
- player_health_records (strictly restricted)
- ai_character_jobs (consent, provider, status, private asset references)
- audit_logs, app_settings

All access to sensitive records must be enforced by server-side policies. Never trust role values supplied by the browser. Health records and minors' images require explicit consent and restricted storage. QR attendance must validate a short-lived session on the server and prevent replay/duplicate submissions.
