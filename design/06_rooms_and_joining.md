# 06 Rooms and Joining

## Room types
| | Standard room | Special room |
|---|---|---|
| Created by | The server, automatically, when a player joins with no room code | The projector display, through the host |
| Joined by | Any player who opens the join page | Players who scan the QR code or type the room code |
| Start | Any player in the room, once the threshold is met | The host, manually |
| Settings | Defaults from `/data` | Set by the host before start |
| Team count | Computed from player count | Computed from player count, host can override |

## Room codes
- Four characters from an alphabet with no look-alikes (no 0, O, 1, I, L). Example: `K7XQ`.
- Codes are unique among active rooms.
- Codes are not reused while a room is active.

## Standard room lifecycle
1. **Join:** A player submits a display name. If an unstarted standard room exists, the player joins it. If none exists, the server creates one.
2. **Waiting:** The room shows the list of players and a countdown that starts when the second player joins.
3. **Ready:** Once at least 2 players are present and 15 seconds have passed since the second player joined, the Start button enables for all players in the room.
4. **Start:** Any player presses Start. The room locks and the game begins.
5. **Overflow:** Players who join after start are placed into a new standard room. The started room continues without them.

Rules:
- A standard room with only 1 player never starts.
- If a room has 2 or more players but nobody presses Start, the room waits. It does not auto-start in v1 (see `14_open_questions.md`).
- The 15-second window restarts only once, when the second player joins. Later joins do not reset it.

## Special room lifecycle
1. **Create:** The host opens the projector display and chooses the question set, number of rounds, and time per question. The server creates a special room and returns a room code and join URL.
2. **Display:** The projector shows the room code, QR code, and a live count of joined players.
3. **Join:** Players join by code or QR. The room accepts joins until the host starts it.
4. **Start:** The host presses Start. The room locks.
5. **Late joins:** Not allowed after start. Late joiners see a message that the game has started. They can join a new standard room.

## Team assignment
- Team count follows the player-count tiers in `game.config.json` (see `01_game_rules.md`).
- Team count is recalculated on every join or leave while the room is waiting. When the count changes, all players are rebalanced across the new teams.
- The team count locks when the game starts.

## Host access
- Creating a special room returns a `roomCode` and a `hostToken`. The server stores only a hash of the token.
- The projector page keeps the token on its device and shows a host controls link. The host controls page reads the token from the URL fragment (`#token=...`). Fragments are not sent to the server in normal requests, so the token does not land in server logs.
- Host events require a valid token. Players never receive it.
- If the token is lost, the room keeps running but no one can control it. It closes after the inactivity timeout.

## Capacity
- A room has a configured maximum (default 200, set in `/data/game.config.json`).
- A special room at capacity shows a full message to new joiners.
- A standard room at capacity creates a new standard room.

## Edge cases
- **Host leaves a special room before start:** The room stays open for 5 minutes, then closes. Players see a message.
- **Host disconnects mid-game:** The game continues. The host can reconnect and resume controls within the grace period.
- **All players leave:** The room closes after 2 minutes with no connected players.
