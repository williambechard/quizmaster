# 002 Realtime Room Flow (DRAFT, not started)

Status: implemented. Automated checks pass. The manual browser check is still open (see Status below).

## Goal
Make a room work end to end, from creation to start, over Socket.IO:
- The host creates a room from the group dashboard and gets a room code, QR code, and host token.
- Players join with the room code, get a seat on a team, and see the lobby.
- Only the host can start the game. After the start, no one else can join.
- Players who drop can resume their seat within the grace period.
- Every join attempt is written to the join log.

Rounds, scoring, and bonuses are out of scope. They go in plan 003.

Design references: `04_realtime_protocol.md`, `06_rooms_and_joining.md`, `01_game_rules.md` (teams, tiers), `05_data_model.md` (`join_log`), `11_host_and_projector_views.md`, `17_security.md`.

## Scope
In scope:
- Shared event names, payload schemas, and room state types.
- Backend room store, lobby rules, team assignment, tokens, rate limits, and lobby timeouts.
- Socket handlers for create, join, resume, heartbeat, remove seat, and start.
- Join logging for every attempt, using the existing `createJoinLog`.
- Minimal player join and lobby screens, and a minimal dashboard create-room and lobby screen.

Out of scope:
- Rounds, answers, scoring, bonuses, and reveals (plan 003).
- Supabase persistence of rooms, games, and results. Rooms live in memory in this plan.
- Supabase-backed join log sink. The in-memory sink is used in this plan.
- Google sign-in (stretch).

## Decisions to confirm before implementation
1. **Room creation transport.** Confirmed: HTTP `POST /rooms`. Creation happens before any socket session exists, so an endpoint can return clear status codes (403 disabled, 429 rate limited, 409 too many rooms) and use standard IP rate limiting. Socket events handle live traffic after the room exists.
2. **Where the player token lives.** Confirmed: `sessionStorage`.
3. **QR code library.** Confirmed: `qrcode` package, rendered as SVG on the dashboard.
4. **Removed players.** Confirmed: a removed player can rejoin with the code. The removal is logged.
5. **In-memory join log.** Confirmed for this plan.

Question set picking is deferred to the content plan, since no question sets exist yet. The create form takes rounds and time per question only.

Wrong-code limit: 30 wrong codes per IP per 10 minutes, so one mistyped code at an office network does not block other people behind the same address.

## Steps

### A. Shared contracts (`shared/`)
- [ ] Add `CLIENT_EVENTS` and `SERVER_EVENTS` constants in `shared/src/events/` (names from `04_realtime_protocol.md`).
- [ ] Add zod schemas and types for each payload in `shared/src/payloads/`: `room:join`, `room:start`, `room:remove-seat`, `session:resume`, `client:heartbeat`, and the server `room:state`, `room:joined`, and `error` payloads. Every schema is strict.
- [ ] Add room state types in `shared/src/state/`: room code, phase (`lobby`, `started`, `closed`), players (id, display name, team ID, joined at), teams (ID, name, color token, member count), and a version number.
- [ ] Tests: invalid payloads are rejected, and unknown keys are rejected.

### B. Backend: pure rules (`backend/src/engine/teams/`)
- [ ] `teamCountForPlayers(tiers, playerCount)` returns the team count from the tiers in `game.config.json`.
- [ ] `assignTeam(players, teamCount)` places a new player on the team with the fewest members. `rebalance(players, teamCount)` redistributes all players when the count changes.
- [ ] Tests: boundaries at 40, 41, 80, 81, 120, 121, and 200 players. Rebalance keeps team sizes within one of each other.

### C. Backend: tokens and codes (`backend/src/security/`)
- [ ] `generateToken()` returns 256 bits as base64url. `hashToken(token)` returns SHA-256 hex. `tokensMatch(a, b)` compares hashes in constant time.
- [ ] `generateRoomCode()` uses `crypto.randomInt` over the alphabet from `design/06_rooms_and_joining.md` (no 0, O, 1, I, L), six characters, and checks uniqueness among open rooms.
- [ ] Tests: uniqueness, alphabet, constant-time comparison wrapper, and token length.

### D. Backend: room service (`backend/src/services/rooms/`)
- [ ] In-memory room store keyed by room ID, with a code index. Closed rooms are removed.
- [ ] `createRoom`: checks `ROOM_CREATION_ENABLED`, the open-room cap (`limits.maxActiveRooms`), and the per-IP creation limit (`limits.maxRoomCreatesPerIpPerHour`). Returns the room code and host token. Stores only the token hash.
- [ ] `joinRoom`: checks the code (wrong code and started or closed rooms return the same error), capacity, the display name (length 1 to 20, control characters stripped, blocklist from `data/blocklist.json`), and the per-IP wrong-code limit. Assigns a team and returns a player token. Records every attempt in the join log.
- [ ] `startRoom`: host token required. Locks the room and the team count. Only the host can call it.
- [ ] `removeSeat`: host token required. Logs the removal.
- [ ] `resumePlayer`: player token required. Restores the seat if the player dropped within `reconnectGraceSeconds`.
- [ ] Lobby timeouts: close the lobby after `lobbyNoHostMinutes` with no connected host, and after `lobbyNoPlayersMinutes` with no connected players. Use an injected clock and timers.
- [ ] Unit tests for each rule, with a fake clock. Tests cover: a join after start is refused and logged as `room_started`, a wrong code is logged without the code, and a removed seat cannot resume.

### E. Backend: transport (`backend/src/transport/`)
- [ ] HTTP `POST /rooms` for room creation (decision 1). Body is validated. Response contains the room code, join URL, and host token. Rate limited per IP.
- [ ] Socket.IO handlers for `room:join`, `session:resume`, `client:heartbeat`, `room:remove-seat`, and `room:start`. Each handler validates its payload with the shared schema before calling the service.
- [ ] Host events read the host token from the Socket.IO `auth` handshake, not from the query string. Rejected host events are logged as authorization failures without the token value.
- [ ] Broadcast a `room:state` snapshot to the room after every change. Snapshots never include tokens or token hashes.
- [ ] Per-socket event rate limit. Excess events are dropped.
- [ ] Heartbeat: the projector and host clients send `client:heartbeat` every 60 seconds while a room is open.

### F. Backend: integration tests (`backend/tests/integration/`)
- [ ] Real Socket.IO server on a random port. A host creates a room, three players join, team counts follow the tiers, the host starts the game, and a fourth join is refused.
- [ ] Only the host can start. A player's start attempt is refused and logged.
- [ ] A player drops and resumes within the grace period, and keeps the same team. After the grace period, the resume is refused.
- [ ] A lobby with no host closes after the configured timeout.
- [ ] Payloads over 16 KB are refused without crashing the server.
- [ ] The response for a wrong code is the same whether the code is unknown or belongs to a started room.

### G. Frontend: player app (`frontend-player/`)
- [ ] `JoinScreen`: code input, pre-filled from `/join/:code`, and name input. Shows the same message for every refused join.
- [ ] `WaitingScreen`: team name and color, and the player list. Shows "waiting for the host" until the game starts.
- [ ] Session: stores the player token in `sessionStorage` (decision 2). On reload, sends `session:resume`.
- [ ] Tests for both screens and the session hook.

### H. Frontend: dashboard (`frontend-group-dashboard/`)
- [ ] `CreateRoomScreen`: question set picker and round count, then create. Stores the host token in the page's memory and on the URL fragment, as `design/17_security.md` describes.
- [ ] `LobbyScreen`: large room code, QR code (decision 3), player count, team layout, and the join time for each player. Start button and remove-seat action.
- [ ] The fragment is removed from the address bar after it is read.
- [ ] Tests for both screens.

### I. Shared UI (`ui/`)
- [ ] Move any component used by both player and dashboard (for example, the room code display) into `ui/` using the three-file rule. Components used by one app stay in that app.

### J. Verification
- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test`, and `npm run build` pass.
- [ ] The backend integration tests pass against a real Socket.IO server.
- [ ] Manual check: run the backend, the dashboard, and the player app locally. Create a room, join from two browser windows, start the game, and try a fourth join. Record the result in the plan.
- [ ] Join log: each attempt appears in the in-memory log with the expected outcome, and no raw IP address or wrong code is recorded.
- [ ] `/health` still returns 200.

## Risks
- **Single instance state.** Rooms live in memory, so a restart ends every live room. This matches `14_open_questions.md` (P5).
- **Heartbeat dependency.** Render spins down the free instance without traffic. The heartbeat in step E is required for the lobby to survive a long wait.
- **Scope.** The frontend steps add real UI work. If the backend steps take longer than expected, split G and H into plan 002b.

## Done when
Every step is checked, the decisions above are confirmed, the manual check is recorded, and the plan is moved to `plan/completed/`.

## Status
Implemented:
- Steps A to H: shared contracts, room rules, tokens and room codes, room service with lobby timeouts, HTTP room endpoint, Socket.IO handlers, backend unit and integration tests, player join and waiting screens, dashboard create and lobby screens with QR code and remove-seat.
- Step I: no component is shared between apps yet, so nothing moved to `ui/`. `UIRoomCodeCard` and `UIPlayerRow` are used only by the dashboard.

Automated results (final run):
- Typecheck, lint, format check, tests (backend 69, player 5, dashboard 7, shared 7, editor 1), and production build all pass.
- Dependency audit: 0 vulnerabilities. A high-severity `ws` advisory came in through `socket.io-client`. It is fixed by a root `overrides` entry and a root devDependency on `ws@^8.23.1`.
- Dev servers for all three apps return 200 for `index.html` and `src/main.tsx`.

Deviations from the draft:
1. Question set picker removed from the create form. Question sets arrive with the content plan.
2. SCSS uses `@use "tokens" as *;` with a Vite `loadPaths` entry for `ui/src/styles`, not `@use "@styles/tokens"`. `design/08_styling_tokens.md` still shows the old form and needs updating.
3. The test setup calls Testing Library `cleanup` after each test, because Vitest globals are off.

Still open:
- Manual check (step J): run the backend, dashboard, and player app locally in two browser windows. Create a room, join from both windows, start the game, and try a late join. Record the result here. Not run here: no browser available.
- Join log check: the in-memory log is verified by the integration and unit tests. Confirm it manually once the browser check is done.
