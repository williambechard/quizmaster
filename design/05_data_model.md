# 05 Data Model

There are two data stores: Supabase (persistent content and results) and `/data` (tunable configuration files in the repo).

## Supabase tables

### `question_sets`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| title | text | |
| description | text | Optional |
| created_by | uuid, FK to auth.users | |
| created_at | timestamptz | |
| is_active | boolean | Only active sets can be picked for a game |

### `questions`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| set_id | uuid, FK to question_sets | |
| position | int | Order within the set |
| type | enum | `true_false`, `multiple_choice`, `numeric` |
| text | text | |
| options | jsonb, nullable | Array of strings for multiple choice |
| correct_answer | text | For numeric, stored as a string and parsed |
| numeric_tolerance | numeric, nullable | Accepted +/- range for numeric questions |
| time_limit_seconds | int, nullable | Not set by editors (plan 007). Cleared by migration 20261204000000. Null uses the game setting. |
| base_points | int, nullable | Not set by editors (plan 007). Cleared by migration 20261204000000. Null uses the game default. |

Row Level Security: only active editors (see `editors`) can write. Players never read `correct_answer` directly. The server reads it and strips it before sending to clients.

### `editors`
Lists the people allowed to use the admin area. Sign-in uses Google through Supabase Auth, but Google sign-in alone does not grant access.

| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| email | citext, unique | Google account email. Matched at sign-in. |
| role | enum | `admin` (manages editors and all sets) or `editor` (manages own sets) |
| auth_user_id | uuid, nullable, FK to auth.users | Filled in on first sign-in |
| is_active | boolean | Set to false to revoke access without deleting history |
| added_at | timestamptz | |

Sign-in flow:
1. The editor signs in with Google through Supabase Auth.
2. The app looks up the email in `editors`. If there is no active row, the app signs the user out and shows a message.
3. On a match, the app stores `auth_user_id` on the row.

Row Level Security uses an `is_editor()` function that checks for an active row whose `auth_user_id` equals `auth.uid()`. Write policies on `question_sets` and `questions` call it. Only `admin` rows can change `editors`.

### `games`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| room_code | text | |
| set_id | uuid, FK | |
| rounds | int | |
| team_count | int | |
| started_at / ended_at | timestamptz | |
| host_token_hash | text, nullable | SHA-256 hash of the host token. The token itself is never stored. |

### `join_log`
Every join attempt is logged, successful or not. It is the record used to spot a rogue user.

| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| attempted_at | timestamptz | Server time of the attempt |
| room_id | uuid, nullable, FK to games | Empty when the code matched no room. Failed codes are never stored. |
| outcome | enum | `accepted`, `wrong_code`, `room_started`, `room_full`, `rate_limited`, `name_rejected` |
| display_name | text, nullable | Only for attempts that reached the name check |
| ip_hash | text | HMAC-SHA256 of the client IP, keyed with `JOIN_LOG_HASH_KEY` (environment variable, server only). The raw IP is never stored. |

Rows are deleted with the event results under the retention rule (`game.config.json`, `retention.playerResultsDays`).
### `game_results`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| game_id | uuid, FK to games | |
| team_name | text | |
| team_points | int | |
| final_rank | int | |

### `player_results`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| game_id | uuid, FK | |
| display_name | text | |
| team_name | text | |
| points | int | |
| best_streak | int | |
| correct_count | int | |
| joined_at | timestamptz | When the player's seat was created |

### `bonus_events`
| Column | Type | Notes |
|---|---|---|
| id | uuid, PK | |
| game_id | uuid, FK | |
| round_number | int | |
| bonus_key | text | Matches a key in `/data/bonuses.config` |
| team_name | text | |
| points | int | |

Results are written once, when the game ends. Live state is never written to Supabase during play.

## `/data` configuration files
Tunable values live in `/data` at the repo root, as JSON, so they can be edited without touching code. Each file is validated at server startup. A broken file stops startup with a clear error.

| File | Contents |
|---|---|
| `game.config.json` | Default time per question, reveal duration, speed bonus cap, team tiers mapping player count to team count (see `01_game_rules.md`), streak thresholds and multipliers, checkpoint interval (5), grace period, lobby timeouts, max players per room |
| `teams.config.json` | Team list, up to 8 teams: name, color token name, emblem key |
| `effects.config.json` | Motion timings shared by CSS and JavaScript, intensity levels, particle budgets per level, per-effect toggles (see `15_motion_and_effects.md`) |
| `bonuses.config.json` | Bonus definitions: key, title, description, type (checkpoint or random), points, probability, and the confidence window (default 1/3) |
| `branding.config.json` | Game title, logo asset key, app label shown to players |
| `copy.config.json` | User-facing strings for player and projector screens (optional, keeps text out of components) |

Rules for `/data`:
- No secrets. Secrets stay in environment variables.
- Every value that a designer might tune belongs here. Components never hardcode gameplay numbers.
- Changes to these files take effect on the next server start. Team colors and copy take effect on the next client build.
