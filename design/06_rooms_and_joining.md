# 06 Rooms and Joining

## One mode: event rooms
Every game is an event room created from the group dashboard on the large screen. The app has no public or auto-created rooms. A room is locked by its code and QR code. A person can join only with that code, and only while the room is still in the lobby.

## Room code
- Six characters from an alphabet with no look-alikes (no 0, O, 1, I, L). Example: `K7XQ9M`.
- Unique among open rooms. A code is not reused while its room exists.
- The code stops working when its room closes.
- Length is set in `/data/game.config.json` (`rooms.roomCodeLength`, default 6).

## Joining
There are two ways in:
1. **QR code:** The projector shows a QR code that encodes the player app's join link with the code filled in (`/join/<CODE>`). Scanning it opens the join screen with the code already entered.
2. **Code entry:** The player opens the player app, which shows an "Enter room code" field, then asks for a display name.

Server rules for every join:
- The code must match an open room in its lobby. The error for a wrong code and for a started or closed room is the same, so an outsider cannot tell which codes exist.
- The room must have space (see Capacity).
- Failed code attempts are rate limited per IP address (see `17_security.md`).
- The display name passes the length, character, and blocklist checks in `17_security.md`.
- Every attempt is written to `join_log` with its server time and outcome, including attempts that fail. Each seat records `joined_at`. See `05_data_model.md`.
- All joins pass one access gate. The MVP gate checks the room code only. A Google sign-in check can be added later inside the same gate (see "Player access" in `17_security.md`).

## Room lifecycle
1. **Create:** The host picks the question set, number of rounds, and time per question on the dashboard. The server creates the room and returns the room code and a host token. The projector shows the code and QR code.
2. **Lobby:** Players join. The projector shows the player count and the team layout. The team count follows the tiers in `01_game_rules.md` and updates on every join or leave.
3. **Start:** The host presses Start when everyone is in. The room locks, so no new players can join, and the team count is fixed.
4. **Play:** Rounds run. The host controls pacing (see `11_host_and_projector_views.md`).
5. **End:** The final checkpoint runs, results are saved, and the room closes.

Rules:
- Only the host can start a game. Players cannot start it.
- A started room never takes new players. A late player sees "This game has already started" and cannot join.
- A lobby closes after 5 minutes with no connected host. A lobby also closes after 5 minutes with no connected players.
- A player who drops during play can reconnect within the grace period (2 minutes) with their player token.
- If the host drops during play, the game keeps running. The host reconnects with the same host token.
- A room closes 2 minutes after its last connected player leaves.

## Team assignment
- The team count follows the player-count tiers in `game.config.json` (see `01_game_rules.md`).
- The count is recalculated on every join or leave while the room is in the lobby. When it changes, all players are rebalanced across the new teams.
- Each new player joins the team with the fewest members.
- The team count locks when the game starts.

## Host access
- Creating a room returns a `roomCode` and a `hostToken`. The server stores only a hash of the token.
- The projector page keeps the token on its device and shows a host controls link. The host controls page reads the token from the URL fragment (`#token=...`). Fragments are not sent to the server in normal requests, so the token does not reach server logs.
- Host events require a valid token. Players never receive it.
- If the token is lost, the room keeps running but no one can control it. It closes when the lobby or room times out.

## Capacity
- A room holds up to 200 players (`rooms.maxPlayersPerRoom`).
- A full room shows "This game is full" to new joiners.
- Groups above 200 are not split across rooms in v1. Open question O1 in `14_open_questions.md` covers this.
- The server caps the number of open rooms at once (`limits.maxActiveRooms`).

## Edge cases
- **Host closes the browser before start:** The lobby stays open for 5 minutes, then closes. Players see a message.
- **Wrong code entered repeatedly:** Joins from that IP address are blocked for a short time (see `17_security.md`).
- **Two players with the same display name:** Allowed. Players are identified by their player token, not by name.
