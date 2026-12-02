# 001 Event-Only Cleanup and Join Log

## Goal
Bring the code in line with the event-only design decisions:
- Remove the standard-room settings from the config and schemas.
- Rename the room-creation kill switch to match the event-only model.
- Add the join log: a record of every join attempt with its server time, outcome, and a keyed IP hash.

Design references: `06_rooms_and_joining.md`, `05_data_model.md` (`join_log`, `joined_at`), `17_security.md` (Player access, logging, secrets), `14_open_questions.md` (D3, D10, D11, D12).

## Scope
In scope:
- Config and schema changes for event-only rooms.
- Env var rename and the new `JOIN_LOG_HASH_KEY` secret.
- Shared outcome enum for join attempts.
- IP hashing helper and the join log service (pure, with an injected sink).
- The `join_log` migration with row level security enabled.

Out of scope (later plans):
- Socket join handler and room state (realtime plan). The join log service is not yet called from a socket handler.
- Supabase client wiring. The service uses an injected sink, and a Supabase-backed sink comes later.
- Google sign-in (stretch goal).

## Steps

### A. Config cleanup
- [x] In `data/game.config.json`, replace the standard and special room fields with: `roomCodeLength` (6), `lobbyNoHostMinutes` (5), `lobbyNoPlayersMinutes` (5), `emptyRoomCloseMinutes` (2). Keep `maxPlayersPerRoom` (200) and `reconnectGraceSeconds` (120).
- [x] Update `shared/src/config/schemas.ts` to match. Add a test that rejects a room code length other than 6.

### B. Environment
- [x] Rename `SPECIAL_ROOMS_ENABLED` to `ROOM_CREATION_ENABLED` in `backend/src/config/env.ts`, `env.test.ts`, and `backend/.env.example`.
- [x] Add `JOIN_LOG_HASH_KEY` as a required variable, at least 32 characters. Add tests: it is required, and a short value is rejected without being echoed.
- [x] Update `design/17_security.md` to the new variable name.

### C. Shared contract
- [x] Add `JOIN_OUTCOMES` (`accepted`, `wrong_code`, `room_started`, `room_full`, `rate_limited`, `name_rejected`) and the `JoinOutcome` type to `shared/src/domain/`. Export them from `shared/src/index.ts`.

### D. IP hashing
- [x] Add `backend/src/security/hashClientIp.ts`: HMAC-SHA256 of the IP, keyed with `JOIN_LOG_HASH_KEY`, returned as lowercase hex.
- [x] Tests: the same IP and key give the same hash. A different key gives a different hash. The output does not contain the IP.

### E. Join log service
- [x] Add `backend/src/services/joinLog/joinLog.ts`. It takes an injected clock, an IP hasher, and a sink. `recordJoinAttempt` writes the server time, room ID (or null), outcome, display name (or null), and IP hash. It never accepts or stores a raw IP.
- [x] Tests with a fake clock and an in-memory sink: the time comes from the clock, a wrong-code attempt has a null room ID, and the stored row contains no raw IP.

### F. Migration
- [x] Add `supabase/migrations/20261201000000_join_log.sql`. It creates `join_log` with the columns in `05_data_model.md`, a check constraint on `outcome`, an index on `attempted_at`, and row level security enabled with no policies. Only the service role writes to it.
- [x] Record two follow-ups for the realtime plan: `join_log.room_id` gets a foreign key to `games(id)`, and `player_results.joined_at` is added when the game tables are created. The migration leaves the foreign key out because `games` does not exist yet.

### G. Verification
- [x] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test`, and `npm run build` pass.
- [x] Backend refuses to start without `JOIN_LOG_HASH_KEY`, and the error names the variable.
- [x] Backend starts with a valid environment, and `/health` returns 200.
- [x] Migration applied to the Supabase dev project with `supabase db push`. Checked in the SQL editor: RLS is on and the table is empty. The anon key gets `permission denied`, as intended.

## Carried over from plan 000
- Frontend dev servers were not started in this environment. Confirm locally with `npm run dev --workspace <app>`.
- CI has not run on a pull request yet.

## Done when
Every box above is checked and the work is reviewed. Then move this file to `plan/completed/`.
