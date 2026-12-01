# 03 Architecture

## Overview
```
 Player device (web)  ──┐
 Player device (web)  ──┼── WebSocket (Socket.IO) ──┐
 Projector display    ──┤                           │
 Host controls        ──┘                           ▼
                                        Node server (Render)
                                        - room manager
                                        - game engine (rules, timers, scoring, bonuses)
                                        - HTTP API (rooms, content reads, results)
                                                    │
                                                    ▼
                                        Supabase (PostgreSQL, Auth, Storage)
                                        - questions and sets
                                        - teams and bonus definitions (if edited in DB)
                                        - game results
```

## Responsibilities
| Part | Owns | Does not own |
|---|---|---|
| Player client | Rendering the current state, submitting answers, joining rooms | Scoring, timers, team assignment |
| Projector client | Rendering the shared screen, room code, QR, leaderboard | Game decisions |
| Host client | Sending host commands (start, skip, pause, end) | Game state |
| Node server | Live game state, timers, scoring, bonuses, room lifecycle | Long-term storage of content |
| Supabase | Question content, past results, auth for content editors | Live game state |

The server is the single source of truth during a game. Clients send intents, such as "I answered B," and the server replies with the new state.

## Server layers
Keep each layer in its own folder with one job:
1. **Transport:** Socket.IO and HTTP handlers. Validates input and calls services.
2. **Services:** Room manager, game session, content loader, results writer. Coordinates the work.
3. **Engine:** Pure functions for scoring, streaks, team assignment, bonus selection. No I/O, so it is easy to test.
4. **Data access:** Supabase client wrapper and repositories.
5. **Config:** Reads `/data` files and validates them at startup.

The engine never imports from transport or data access. Services call the engine and the data layer.

## Client layers
1. **Pages:** One per view (player, projector, host, admin).
2. **Components:** Atomic design, see `07_frontend_structure.md`.
3. **Hooks and services:** Socket connection, game state subscription, content API. Components call hooks, not sockets directly.
4. **Shared types:** Event contracts and game state types, imported from the shared package.

## Shared package
`shared/` holds the event names, payload types, and state types used by both client and server. It has no runtime dependencies beyond TypeScript. Changing a contract means changing one file.

## Config
`/data` at the repo root holds tunable values. Both server and client read them through typed loaders. See `05_data_model.md`.

## Failure behavior
- **Player disconnects:** Their session can resume within a grace period (default 2 minutes) using a stored player token. Their answers and points stay.
- **Server restarts:** All live rooms are lost, since state is in memory. Results already written to Supabase remain. This is acceptable for v1 and is listed in `14_open_questions.md`.
- **Free instance spin-down:** The projector and host clients send a heartbeat every 60 seconds while a special room is active. Render counts inbound WebSocket messages as activity, so the instance stays up during a game.
- **Supabase unavailable:** Live games continue because content is loaded at game start. Results are queued in memory and retried.
