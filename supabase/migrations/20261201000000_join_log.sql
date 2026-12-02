-- Join attempt log (design/05_data_model.md, design/06_rooms_and_joining.md).
-- Written by the backend with the service role only. Failed codes are never stored.

create table public.join_log (
  id uuid primary key default gen_random_uuid(),
  attempted_at timestamptz not null default now(),
  -- Foreign key to games(id) is added in the realtime plan, when the games table exists.
  room_id uuid,
  outcome text not null check (
    outcome in ('accepted', 'wrong_code', 'room_started', 'room_full', 'rate_limited', 'name_rejected')
  ),
  display_name text check (display_name is null or char_length(display_name) <= 20),
  -- HMAC-SHA256 hex digest of the client IP (64 characters). The raw IP is never stored.
  ip_hash text not null check (char_length(ip_hash) = 64)
);

create index join_log_attempted_at_idx on public.join_log (attempted_at);

alter table public.join_log enable row level security;

-- No policies: anon and authenticated users have no access. The service role bypasses RLS.
revoke all on public.join_log from anon, authenticated;
