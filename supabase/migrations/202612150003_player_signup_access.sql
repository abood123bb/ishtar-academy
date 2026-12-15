-- Fix public player signup: schema fields used by the registration flow and authenticated table privileges.
alter table public.players
  add column if not exists age integer,
  add column if not exists player_phone text;

grant select, insert on table public.players to authenticated;
