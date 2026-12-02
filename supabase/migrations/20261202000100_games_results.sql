-- Games, results, bonus events, audit log, and the join log foreign key (design/05_data_model.md).
-- Written by the backend with the service role. Editors can read them (decision 3 in plan 004).

-- One row per room. The ID is the room ID, so join_log rows point at a real game.
create table public.games (
  id uuid primary key,
  room_code text not null,
  -- Slug of the question set the host picked (the question_sets.slug value).
  question_set_slug text not null,
  rounds int not null check (rounds between 1 and 50),
  time_limit_seconds int not null check (time_limit_seconds between 5 and 120),
  team_count int not null check (team_count between 2 and 8),
  created_at timestamptz not null,
  started_at timestamptz,
  ended_at timestamptz
);

create table public.game_results (
  id uuid primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  team_id int not null,
  team_name text not null,
  team_points int not null,
  final_rank int not null,
  unique (game_id, team_id)
);

-- Player names are internal employee data (design/17_security.md, "Privacy").
create table public.player_results (
  id uuid primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  player_id uuid not null,
  team_id int not null,
  display_name text not null,
  points int not null,
  best_streak int not null default 0,
  correct_count int not null default 0,
  joined_at timestamptz not null,
  unique (game_id, player_id)
);

create table public.bonus_events (
  id uuid primary key,
  game_id uuid not null references public.games(id) on delete cascade,
  round_number int not null,
  bonus_key text not null,
  team_id int not null,
  team_name text not null,
  points int not null
);

-- Append-only record of editor and room actions. Only the service role inserts.
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Deferred from the join log migration: every join attempt points at a real game.
alter table public.join_log
  add constraint join_log_room_fk
  foreign key (room_id) references public.games(id) on delete set null;

alter table public.games enable row level security;
alter table public.game_results enable row level security;
alter table public.player_results enable row level security;
alter table public.bonus_events enable row level security;
alter table public.audit_log enable row level security;

revoke all on public.games, public.game_results, public.player_results,
  public.bonus_events, public.audit_log from anon, authenticated;

-- Editors read results and the join log. Nothing in the app writes them except the backend.
grant select on public.games, public.game_results, public.player_results,
  public.bonus_events, public.join_log to authenticated;

create policy games_editor_read on public.games
  for select to authenticated using (public.is_editor());
create policy game_results_editor_read on public.game_results
  for select to authenticated using (public.is_editor());
create policy player_results_editor_read on public.player_results
  for select to authenticated using (public.is_editor());
create policy bonus_events_editor_read on public.bonus_events
  for select to authenticated using (public.is_editor());
create policy join_log_editor_read on public.join_log
  for select to authenticated using (public.is_editor());
