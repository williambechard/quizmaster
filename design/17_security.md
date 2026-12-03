# 17 Security

## Principle
Security is part of the design, not a final review step. Every feature, every design doc, and every change must meet the rules in this doc. If a feature cannot meet them, the feature changes or the decision goes to the user. Where another doc conflicts with this one, this doc wins, and the conflict should be fixed in the same change.

## What we protect

| Asset | Why it matters | Impact if exposed |
|---|---|---|
| Supabase service role key | Bypasses Row Level Security | Full read and write of all data |
| Google OAuth client secret and Supabase JWT secret | Control sign-in | Anyone can forge editor sessions |
| Correct answers before reveal | Core game integrity | Players cheat, the quiz is ruined |
| `editors` allowlist and roles | Controls who can change content | Unauthorized content changes |
| Host tokens | Control of a live room | Someone else can start, pause, or end a game |
| Player display names and results | Employee names and game history | Internal personal data exposed |
| Live game availability | Event day | Quiz disrupted mid-game |

## Who we defend against

| Adversary | Typical attempt | Main controls |
|---|---|---|
| Curious or cheating player | Read network traffic for answers, submit after the deadline, open many tabs | Server authority, answer views, server deadlines, one answer per round |
| Outsider with the room code or URL | Join to spam or troll, flood sockets, guess codes | Short-lived codes, rate limits, display name rules, room caps |
| Someone who finds the projector URL | Try to take host control | Host token required for every host action, token never in the projector page |
| Former employee with an old Google login | Keep editing content | Allowlist `is_active` checked on every write through RLS |
| Internet scanner or attacker | Probe the Render endpoint, flood it | Rate limits, payload caps, CORS allowlist, security headers |
| Malicious CSV author | Formula injection, oversized files | Schema validation, size caps, text-only storage, escaped exports |
| Supply chain | Malicious or vulnerable npm package | Lockfile, audit in CI, dependency review, pinned CI actions |
| Accidental leak | Committed `.env`, secret in logs, screenshot | Gitignore rules, secret scanning, log redaction, no names on projector during play |

## Secrets

### Classification
| Secret | Lives in | Readable by | Rule |
|---|---|---|---|
| Supabase service role key | Render env var `SUPABASE_SERVICE_ROLE_KEY` | Backend process only | Never in a frontend, `data/`, logs, or the repo |
| Join log hash key | Render env var JOIN_LOG_HASH_KEY | Backend process only | Keys the IP hashes in join_log. Rotating it breaks matching for old rows, so rotate only on suspected exposure. |
| Supabase anon key | Vercel env vars for the editor app (`VITE_SUPABASE_ANON_KEY`) | Public by design | Safe only because RLS is enforced. Not used by the player app. |
| Google OAuth client secret | Supabase Auth provider settings | Supabase only | Never in the repo or in any `.env` file of this project |
| Supabase database password | Supabase dashboard and CI secret | Migration tooling only | Rotate if shared |
| Host token | Generated at room creation, returned once | Host device, backend (as hash) | Stored hashed. Never logged. |
| Player token | Generated at join, stored in the player's browser | Player device, backend (as hash) | Stored hashed. Never logged. |

### Rules
1. Secrets live in environment variables or the hosting dashboard. Never in code, `data/`, design docs, plan files, or chat.
2. Vite inlines any variable with the `VITE_` prefix into the public bundle. Only public values (URLs and anon keys) use that prefix. The build fails if a service role key name or value appears in frontend output.
3. Each app has a `.env.example` that lists variable names with empty values. Real `.env` files are never committed (see `.gitignore` at the repo root).
4. The backend refuses to start if a required variable is missing or empty. It does not print secret values in the error.
5. Secret scanning runs in pre-commit and in CI. Any detected secret blocks the change.
6. Production secrets are set only in the production scope of Vercel and Render. Preview deployments use separate values with no production access.
7. Rotate immediately on any suspected exposure: service role key, Google client secret, and any host or player token that may have been logged. Then revoke affected editor sessions.
8. Rotation review once a year, and when an editor with access leaves.

## Authentication and authorization

### Players
- No account. A player's identity is a random token of at least 256 bits, issued at join.
- The server stores a SHA-256 hash of the token, scoped to one room. The token is compared in constant time.
- A player token cannot act in another room or as another player.
- Multiple devices joined under one name are allowed. Each device gets its own token and counts as its own player.

### Hosts
- Creating a room returns a `roomCode` and a `hostToken`. The token is random, at least 256 bits, and bound to that one room.
- The server stores only a hash. The token is compared in constant time.
- The token is sent to the host controls page in the URL fragment (`#token=...`). Fragments are not sent to the server in normal page requests, so they do not appear in server logs.
- After the host page reads the fragment, it removes it from the address bar with `history.replaceState`. This limits leaks through browser history and shared screens.
- The host page sends the token in the Socket.IO `auth` handshake object, never in the URL query string. Query strings are written to proxy logs.
- Host events without a valid token are rejected and logged as an authorization failure, with no token value in the log.
- The projector page never holds the host token. The projector page is read-only.
- The token expires when the room closes.

### Room creation
- Anyone with the group dashboard URL can create a room. This is the accepted v1 risk for skipping host login (open decision P2 in `14_open_questions.md`).
- Mitigations:
  - Rate limit room creation per IP address. The limit is generous enough for one office network, so it counts room creations, not connections.
  - Cap the number of open rooms.
  - Close rooms that have no connected host or players after an inactivity timeout.
  - A kill switch: the `ROOM_CREATION_ENABLED` environment variable turns creation off without a deploy.
- Decision P2 in `14_open_questions.md` asks whether this is acceptable or whether a shared quiz-night passcode should be added.

### Content editors
- Sign-in uses Google through Supabase Auth with the PKCE flow.
- Only the Google provider is enabled. Anonymous sign-in and email and password are disabled.
- A Google account must appear in the `editors` table with `is_active = true`. Google sign-in alone grants nothing.
- Recommended: request the Google `hd` (hosted domain) parameter for the company domain, and check the `hd` claim on the server. This adds a second check on top of the allowlist. Decision logged in `14_open_questions.md`.
- Require the `email_verified` claim to be true.
- OAuth redirect URLs use an exact allowlist: the production and preview domains and `localhost` for development. No wildcards.
- Access tokens use a short lifetime (set to 1 hour or less in Supabase). Revoking access means setting `is_active = false`, and the editor is locked out when their current token expires or the refresh fails.
- Roles: `admin` manages the `editors` table and all sets. `editor` manages only sets they created.
- Every change to `editors`, and every set deletion or publish, writes to `audit_log` (see `05_data_model.md`).

## Player access
Decided for the MVP: room code and QR code only (option A). Google sign-in (option B) is a stretch goal after the MVP.

The room code proves that a person saw the room. It does not prove that the person works here. The options:

| Option | What it proves | Strength | Cost | Status |
|---|---|---|---|---|
| A. Room code and QR code only | The person saw the code on screen or in a shared link | Medium. A photo of the projector shares the code with anyone. | None for players | MVP |
| B. Room code and Google sign-in restricted to the company Workspace domain | The person holds an active company Google account | High. Personal accounts are rejected. | One sign-in per phone, about 5 to 10 seconds. Requires a Google account on the phone. | Stretch, after MVP |
| C. Room code and office Wi-Fi check | The phone is on the office network | Low. Remote staff and mobile data fail. | Breaks hybrid and remote staff | Not planned |

### MVP controls for option A
- Codes are 6 random characters with no look-alikes, so guessing is impractical.
- Wrong-code attempts are rate limited per IP address and per socket.
- A room accepts joins only while it is in the lobby. Once the host starts, the code is dead.
- The lobby closes after 5 minutes with no connected host or no connected players (see `06_rooms_and_joining.md`).
- The host can see the player list on the dashboard. Anyone who joins and should not be there can be removed before the start.

### Hook for option B
The join handler calls one access gate before it creates a seat. In the MVP, the gate accepts any request with a valid room code. Option B adds a second check inside that gate without changing the join flow, the room code, or the client's join screen.

If option B is built later:
- The player app signs in with Supabase Auth, using the same Google provider and PKCE flow as the content editor app.
- The backend checks each join against the Supabase session. The user must exist, `email_verified` must be true, and the Google hosted domain claim (`hd`) must equal the company domain. Confirm the claim name and where Supabase exposes it when the Google provider is configured.
- The backend stores a hash of the verified user ID as the room's seat for that person. One verified identity holds one seat per room. This blocks duplicate joins and impersonation.
- Verified identities are never sent to other players or to the projector. Only the display name is shown.
- The player app then uses the Supabase client. This changes the earlier rule that the player app does not use Supabase. The dashboard still does not use it.
- Identity hashes follow the retention rule in `05_data_model.md` and are deleted with the event results.

Not planned: a rotating QR code. It only blocks photos taken after the lobby closes, and the lobby is short.
## Database and Row Level Security
1. RLS is enabled on every table in the `public` schema. A CI check queries `pg_tables` and fails if any table has RLS off.
2. Policies are deny-by-default. Each table lists its policies explicitly in a migration.
3. The player app and the dashboard do not use the Supabase client at all. Their data goes through the backend, which keeps the database surface small.
4. Only the editor app talks to Supabase directly, using the signed-in user's token, so RLS applies to every call.
5. `correct_answer` is readable only by active editors. The backend reads it with the service role and strips it before any broadcast.
6. Views use `security_invoker = true`, so they respect the caller's RLS. Functions that need `SECURITY DEFINER` set a fixed `search_path` and are reviewed.
7. No string-built SQL. All queries go through the Supabase client or parameterized statements.
8. Migrations are forward-only and reviewed in a pull request. Production changes come only from migrations.
9. Backups are enabled for production. Point-in-time recovery is enabled if the plan supports it.

## Game integrity
- The server is authoritative for timers, scores, streaks, team assignment, and bonuses.
- Correct answers never leave the server before the reveal. The payload builder in `backend/src/engine/views/` is the only place that builds question payloads, and a test checks that no outbound event contains the correct answer before reveal.
- An answer is accepted only when: the player is in the room, the round ID matches the current round, the round is in the question phase, the server clock is before the deadline, and the player has not already answered this round.
- Deadlines and countdowns use server timestamps. Clients show the time, but they do not decide it.
- Room codes:
  - Room codes: 6 characters, no look-alikes. The larger space makes guessing impractical.
  - Join attempts are rate limited per IP and per socket. A failed-code flood is logged.

## Input validation and output encoding
- Every socket and HTTP payload is validated with a zod schema from `shared/` before use. Schemas are strict: unknown keys are rejected.
- Size limits:
  - Socket.IO `maxHttpBufferSize`: 16 KB.
  - HTTP JSON body: 100 KB.
  - CSV upload: 1 MB and 500 rows. Larger files are refused before parsing.
  - Question text: 280 characters. Option text: 100 characters.
  - Display name: 20 characters. Control characters and HTML are stripped on input. Display names are never rendered as HTML.
- A display name blocklist lives in `data/`. It is checked on join.
- React escaping is the default. These are banned in the frontends: `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, and `document.write`. ESLint enforces the ban.
- No Markdown or rich text in questions or names in v1.
- CSV formula injection: cells that start with `=`, `+`, `-`, or `@` are stored as text. Any exported CSV (for results) prefixes those cells with a single quote. Imported values are never evaluated.
- Log lines do not include raw user input with newlines. Input is escaped before logging.
- Object merging from untrusted input uses explicit field mapping, not deep merge, to block prototype pollution.
- The backend never writes files based on user input, so path traversal is not reachable.

## Transport and platform
- HTTPS only. Vercel and Render enforce HTTPS. HSTS is enabled on both.
- CORS allowlist on the backend: the exact frontend origins. Socket.IO `cors.origin` uses the same list. `localhost` origins are allowed only when `NODE_ENV` is development.
- Security headers on all frontends (set in `vercel.json` per project):
  - `Content-Security-Policy`: `default-src 'self'`. `script-src 'self'`. `connect-src` lists only the Supabase URL, the backend URL, and their `wss:` equivalents. `img-src 'self' data:`. `frame-ancestors 'none'`. No inline scripts. Player and dashboard keep `style-src 'self'`, so they avoid `style` attributes in markup. **Exception, editor only:** `style-src 'self' 'unsafe-inline'`. Ant Design (plan 006) injects its component styles at runtime as `<style>` elements, which `style-src 'self'` blocks. Scripts stay locked to `'self'`, so the risk is limited to CSS injection. Verify Motion and canvas-confetti under this policy during the first build.
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` with camera, microphone, and geolocation disabled.
- No third-party scripts, analytics, or tag managers in v1.
- Backend uses `helmet` for response headers, disables `x-powered-by`, and sets `trust proxy` to 1 hop, so client IP comes from Render's proxy and cannot be spoofed through `X-Forwarded-For`.
- Office Wi-Fi puts many players behind one public IP. Per-IP limits are sized for that: they cap room creation and total failed attempts, not the number of concurrent sockets. Per-socket limits cover event spam.

## Availability and denial of service
- Caps: active rooms, total connected sockets, and players per room (200). Values live in `data/game.config.json` where tunable, with hard ceilings in the backend.
- Idle rooms close after the inactivity timeout (see `06_rooms_and_joining.md`).
- Event rate limits per socket. Excess events are dropped and counted. Repeated abuse disconnects the socket.
- Memory is bounded by the room caps. Load test in `10_testing.md` covers 200 clients.

## Privacy and data handling
- Personal data: display names and game results. Treat them as internal employee data.
- Retention: results are kept for a set period, then deleted. The proposed default is 90 days for player-level results (see `14_open_questions.md`). Team totals may be kept longer.
- Logs never contain: player tokens, host tokens, service keys, raw answers, or display names. Logs use IDs and event names. Redaction is tested.
- The projector hides individual names during play (see `11_host_and_projector_views.md`).
- Editors can export results only from the editor app, behind sign-in.
- No cookies are set by the app. Supabase session tokens live in browser storage. Because the CSP blocks third-party scripts and inline script, the impact of a script injection is limited.

## Dependencies and supply chain
- `package-lock.json` is committed. CI uses `npm ci`.
- `npm audit --audit-level=high` runs in CI. A high or critical finding blocks merge unless a documented exception exists.
- Dependabot or Renovate opens weekly update pull requests.
- New dependencies need a reason in the pull request, and a check of maintenance status and install scripts.
- GitHub Actions pin third-party actions to full commit SHAs. Workflows set `permissions: contents: read` by default.
- The repository is private (`github.com/williambechard/quizmaster`). Enable GitHub secret scanning and push protection, and require pull request review on `main` before merge.
- Forks do not receive secrets in CI.
- Deploys to production come only from the main branch.

## Logging, monitoring, and incidents
- Structured logs with levels. Security events are logged: failed host authorization, rate-limit hits, failed editor sign-in, rejected payloads (type only, no content).
- Every join attempt is recorded in `join_log` with server time, outcome, display name, and keyed IP hash. The raw IP address is never stored or logged.
- Rogue-user signals the host and the logs surface:
  - A join after the room started (outcome `room_started`), which shows someone holding an old code.
  - A burst of wrong codes or joins from one IP hash in a short window (outcome `wrong_code` or `rate_limited`).
  - Several joins with the same display name within seconds.
  - Joins that arrive in the last minutes before the host starts, when the lobby has been open a long time without a host.
- The host can remove a seat from the lobby. The removal is logged with the time and the host action.
- Alerts on error-rate spikes and on repeated authorization failures.
- Incident response, in order:
  1. End or pause affected rooms.
  2. Rotate the affected secrets (service role key, Google client secret, or the database password).
  3. Set `is_active = false` for any compromised editor.
  4. Redeploy from a known-good commit.
  5. Record what happened and which controls to add.

## Security testing
Tests required before the first live event:
- Answer leakage: no outbound event carries a correct answer before reveal.
- Token checks: a host event with a wrong or missing token is rejected. A player token from another room is rejected.
- Late and duplicate answers are rejected.
- Oversized and malformed payloads are rejected without crashing the server.
- CSV formula cells are stored and exported as text.
- RLS: an anonymous user cannot read `questions`. An inactive editor cannot write. An `editor` cannot change another editor's set.
- Secret scan and dependency audit pass in CI.
- A reviewer who did not write the code tries to read answers, take host control, and flood a test room, and records the results.

## Checklist for every change
- [ ] No secrets in code, config, docs, logs, or test fixtures.
- [ ] Every new input is validated by a strict schema.
- [ ] Every new host or editor action checks its token or role on the server.
- [ ] No new table without RLS and explicit policies.
- [ ] No new `VITE_` variable holds anything secret.
- [ ] No HTML injection paths (`dangerouslySetInnerHTML` and similar are absent).
- [ ] New logs contain no tokens, names, or answers.
- [ ] New dependencies are reviewed, and `npm audit` is clean.
- [ ] Security tests cover the change.
