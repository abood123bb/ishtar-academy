-- Safe additive migration for the public player registration form.
-- Does not drop or rewrite existing academy data.
alter table public.players
  add column if not exists age smallint,
  add column if not exists player_phone text;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'players_age_range_check'
      and conrelid = 'public.players'::regclass
  ) then
    alter table public.players
      add constraint players_age_range_check
      check (age is null or age between 3 and 70);
  end if;
end $$;
