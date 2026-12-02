# 004 Supabase Persistence and Content (DRAFT, not started)

Status: decisions confirmed. Implementation in progress. Decision 1 is changed: when the database has no active question sets, the backend falls back to the bundled sample set and logs it.

## Goal
Move content and results from in-memory and JSON to Supabase:
- Question sets come from the `question_sets` and `questions` tables, with the sample set as the seed.
- Each game writes its game, team results, player results, and bonus events to Supabase when it ends.
- The join log writes to `join_log` in Supabase instead of memory.
- If Supabase is unreachable, writes wait in a bounded queue and retry. Live games keep running.

Design references: `05_data_model.md` (all tables, `editors`, `audit_log`), `03_architecture.md` (failure behavior), `12_content_pipeline.md`, `17_security.md` (RLS, secrets, audit), `13_deployment.md`.

## Scope
In scope:
- Migrations for content, games and results, audit log, and the `join_log` foreign key that plan 001 deferred.
- Row level security tests for each table.
- Backend repositories for question sets, games, results, and the join log, using the service role key.
- A write queue with retry for the results and join log writes.
- Seeding the sample set into Supabase.
- `player_results.joined_at`, which plan 001 deferred.

Out of scope:
- The content editor screens (plan 005).
- Google sign-in in the editor app (plan 005). The `editors` table and `is_editor()` function are created here, but nothing signs in yet.
- Scheduled retention deletion (a later plan; the table keeps `retention` as data).
- Image questions (v1 excludes them).

## Decisions to confirm before implementation
1. **Where question sets come from.** Recommendation: Supabase only. The backend loads all active sets into memory at startup and refreshes them every 60 seconds. Room creation and game start read from that cache, so the game code stays synchronous. The JSON file becomes the seed only. No silent fallback to the file.
2. **When the game row is created.** Recommendation: when the room is created, with the room's ID as the game ID. The `join_log.room_id` foreign key then points at a real row for every attempt.
3. **Editor access to results.** Recommendation: editors (active rows in `editors`) can read results and the join log in the editor app, read-only. Nobody writes them except the backend.
4. **Outage behavior.** Recommendation: in-memory queue of up to 1,000 writes, retried every 30 seconds, in order. A backend restart loses anything still queued, and that is logged. Writes are never blocked on Supabase during play.
5. **Retention.** Recommendation: defer the deletion job. Record it as a follow-up in `14_open_questions.md`, with the 90-day rule from `game.config.json`.
6. **Seed.** Recommendation: `supabase/seed.sql` inserts the sample set for development. Production content arrives through the editor in plan 005.

## Steps

### A. Migrations (`supabase/migrations/`)
- [ ] `content`: `question_sets` and `questions` per `05_data_model.md`, with check constraints that mirror `questionSetSchema` (question type, option count, unique positions).
- [ ] `editors`: table and the `is_editor()` function (security definer with a fixed search path).
- [ ] `games`, `game_results`, `player_results` (with `joined_at`), and `bonus_events`. RLS on, no anon or authenticated access. Editors get select policies (decision 3).
- [ ] `audit_log`: append-only. Insert allowed for the service role, no update or delete for anyone.
- [ ] Add the foreign key from `join_log.room_id` to `games(id)`.
- [ ] Revoke all privileges from `anon` on every new table.
- [ ] `supabase/seed.sql`: the sample set and its questions. Uses fixed IDs so re-running is safe.

### B. Database tests
- [ ] A script (or SQL tests run through `supabase db test` or the SQL editor) that confirms: RLS is enabled on every public table, anon reads of `questions` return nothing, an inactive editor cannot write, and an editor cannot change another editor's set.
- [ ] `correct_answer` is never returned to anon through the REST API.

### C. Backend: Supabase client and repositories (`backend/src/data/`)
- [ ] Supabase client created from `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, with the service role used only here.
- [ ] `QuestionSetRepository`: loads all active sets with their questions, validates each with `questionSetSchema`, and refuses to start with a clear message if a stored set is invalid.
- [ ] Question set cache: loaded at startup, refreshed every 60 seconds. Room creation and game start read from the cache.
- [ ] `GameRepository`: creates the game row at room creation (decision 2), records start and end times.
- [ ] `ResultsRepository`: writes `game_results`, `player_results`, and `bonus_events` at game end. The bonus events are recorded as they are awarded.
- [ ] `JoinLogRepository`: writes to `join_log`. Hashed IPs only, as today.
- [ ] `audit_log` writes for editor and room actions that are currently in memory.

### D. Backend: write queue (`backend/src/services/persistence/`)
- [ ] A single ordered queue for all writes, with a size cap of 1,000 and a retry every 30 seconds.
- [ ] When the queue is full, the oldest non-critical writes (join log) are dropped first, and each drop is logged. Results are kept longest.
- [ ] Tests with a fake repository that fails for a time, checking order, retry, cap, and drop behavior.

### E. Backend: wiring
- [ ] Room creation writes the game row through the queue. The room service keeps its synchronous interface.
- [ ] The memory join log sink and memory results store are replaced by the Supabase-backed versions. The in-memory versions stay only for tests.
- [ ] `player_results.joined_at` is filled from the seat's join time. The game setup passes it through.
- [ ] The `join_log` foreign key is satisfied because the game row exists before any join is logged.

### F. Verification
- [ ] Unit tests for the queue, the cache refresh, and each repository's mapping, using fakes.
- [ ] Integration test against a test double for Supabase: a full game writes one game row, the team and player results, and the bonus events.
- [ ] Manual check on the dev project: play a short game, then confirm rows appear in `games`, `game_results`, `player_results`, and `join_log`. Record the query output in the plan.
- [ ] Confirm the service role key is not in any frontend bundle (existing CI check plus a grep of `dist`).
- [ ] Typecheck, lint, format, tests, build, and `npm audit --audit-level=high` pass.

## Risks
- **Foreign keys and ordering.** A join log row can reference a game row that hasn't reached Supabase yet. The single ordered queue prevents this, but a long outage can delay every write behind it.
- **Cache staleness.** A set edited in the editor takes up to 60 seconds to appear for new rooms. Acceptable for v1.
- **Restart during an outage.** Queued writes are lost. The log line makes that visible.
- **Cost of free tiers.** Supabase free projects pause after inactivity. Check the project is active before a quiz night.

## Done when
Every step is checked, the decisions above are confirmed, the manual check is recorded, and the plan is moved to `plan/completed/`.

## Status
Implemented in code and passing automated checks. Waiting on the developer to apply the migrations to the dev project and run the manual check.

Done:
- Migrations: `20261202000000_content.sql` (question sets, questions, editors, `is_editor()`, `is_admin()`, policies) and `20261202000100_games_results.sql` (games, results, bonus events, audit log, the `join_log` foreign key, read policies for editors). Seed in `supabase/seed.sql`.
- Backend: question set cache with fallback to the bundled sample (decision 1 as confirmed), Supabase persistence (service role only), an ordered write queue with retry and a size cap, deterministic IDs so retries do not duplicate rows, and wiring for game rows, join logs, results, and audit entries.
- Tests: queue ordering, retry, permanent-failure drop, and cap; cache fallback and refresh failure; the write-order path through the room flow; deterministic UUIDs. Backend total: 108 passing.

Deviations:
1. `question_sets` has a `slug` column and `games` stores `question_set_slug`. The API uses slugs, so this avoids a lookup on every room creation.
2. `questions` stores `external_id` (for example `q01`) next to the UUID, to match the JSON sample.
3. Bonus events are written with the game result at the end, not as each bonus is awarded. This keeps one write per game.
4. Memory stores for join logs and results are capped (5,000 and 500 rows), so a long-running process does not grow without limit.

Still open:
- Step B (database tests for RLS) is not written. Check it with the manual SQL below.
- Manual check (step F): apply the two new migrations with `supabase db push`, paste `supabase/seed.sql` into the SQL editor (`db push` does not run seeds), set the real `SUPABASE_URL` and service role key in `backend/.env`, play a short game, then confirm rows in `games`, `game_results`, `player_results`, `bonus_events`, and `join_log`.
- Plan 005 (content editor) is not started.