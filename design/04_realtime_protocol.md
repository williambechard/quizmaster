# 04 Real-time Protocol

## Principles
- Events are named `domain:action`, for example `room:join` or `answer:submit`.
- Every event payload and state object is typed in `shared/`.
- The server validates every incoming payload. Invalid payloads are rejected with an error event and are not acted on.
- Host events also carry the `hostToken` returned when the room was created. The server compares its hash and rejects mismatches.
- The server broadcasts state snapshots, not deltas, so reconnecting clients can recover from one message.

## Client to server events
| Event | Payload | Who may send |
|---|---|---|
| `room:join` | `{ roomCode?, displayName, playerToken? }` | Player |
| `room:create-special` | `{ settings }` | Projector page, rate limited. Returns `roomCode` and `hostToken`. |
| `room:start` | `{ roomCode }` | Any player in a standard room once the threshold is met; host in a special room |
| `answer:submit` | `{ roomCode, roundId, answer }` | Player, once per round |
| `host:skip-reveal` | `{ roomCode, hostToken }` | Host |
| `host:pause` / `host:resume` | `{ roomCode, hostToken }` | Host |
| `host:end` | `{ roomCode, hostToken }` | Host |
| `session:resume` | `{ roomCode, playerToken }` | Player after disconnect |
| `client:heartbeat` | `{ roomCode }` | Projector and host pages, every 60 seconds while a special room is active. Keeps the Render instance awake. |

## Server to client events
| Event | Payload | Sent to |
|---|---|---|
| `room:state` | Full room state snapshot | Everyone in the room |
| `round:started` | Question (without the correct answer), deadline timestamp | Everyone |
| `round:revealed` | Correct answer, answer distribution, points awarded | Everyone |
| `score:updated` | Team totals, player points and streak | Everyone (team view filters) |
| `bonus:announced` | Bonus id, title, affected team, points | Everyone (popup on projector and devices) |
| `game:ended` | Final standings, results id | Everyone |
| `error` | Code and message | Sender only |

## Rules
- Correct answers are never sent before the reveal. The question payload omits them.
- Deadlines are sent as server timestamps. Clients compute the countdown from the offset between server and client time, so a laptop with a wrong clock still shows the right time.
- A snapshot includes a `version` number. Clients ignore snapshots older than the one they hold.
- Answers after the deadline are rejected by the server, even if the client sent them in time.

## Reconnection
1. On join, the server returns a `playerToken`. The client stores it in local storage.
2. On reconnect, the client sends `session:resume`. The server re-attaches the player to their room and team and sends a fresh `room:state`.
3. If the room has ended or the grace period has passed, the server sends `error` and the client returns to the join screen.

## Rate limits
- `answer:submit`: one accepted answer per player per round. Extra attempts are dropped.
- `room:join`: a small per-IP limit to stop accidental flooding.
