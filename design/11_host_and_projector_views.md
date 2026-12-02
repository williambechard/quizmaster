# 11 Host and Projector Views

## Views overview
| View | Device | Who uses it | Login |
|---|---|---|---|
| Player | Phone or laptop browser | Every participant | Room code only for the MVP. Google sign-in is a stretch goal (see `17_security.md`). |
| Projector | Large screen, read-only | Shared display | None. Creating a room returns the host token. |
| Host controls | Host's laptop or phone | Host | Host token from room creation |
| Content editor | Browser (`frontend-content-editor/`) | Content editors | Google sign-in through Supabase Auth, limited to active editors |

The projector and host controls may run on the same laptop in two windows, or on separate devices. The projector view is read-only. All control actions go through the host view.

## Player view
Screens, in order:
1. **Join:** Room code input (pre-filled from the QR link) and display name.
2. **Waiting:** Team assigned, list of players, waits for the host to start.
3. **Question:** Question text, answer options or number input, countdown, submit state.
4. **Answer submitted:** Confirmation that the answer is locked in. Shows waiting for others.
5. **Reveal:** Correct answer, whether the player was right, points earned, streak and multiplier.
6. **Bonus popup:** Overlay when a bonus lands on the player's team. Dismisses automatically.
7. **Game end:** Team placement, the player's own result, and team points.

Players never see other players' answers before the reveal, and never see bonus conditions in advance.

## Projector view
Screens, in order:
1. **Lobby:** Large room code, QR code, join URL, live player count, team preview.
2. **Question:** Question text in display size, large countdown, answer options with no correct marker.
3. **Reveal:** Correct answer highlighted, distribution of answers as bars, points awarded per team.
4. **Standings:** Team leaderboard after each checkpoint or round.
5. **Bonus announcement:** Full-screen banner with bonus title and the name of the team that earned it. Holds for a short time, then returns to the previous screen.
6. **Game end:** Final team standings with a short celebration animation.

The projector uses display-size tokens. It does not show individual player names during play, to keep the screen clean. Individual names appear on the end screen only if the host turns that on.

## Host controls
Shown on the host device, not the projector:
- Create room, with question set, rounds, time per question, and team override.
- Start game, skip reveal, pause and resume, end game.
- Live counts: players joined, answers received for the current round.
- Lobby list with each player's join time and the live join log, so the host can spot a join that looks wrong. Remove a seat from here.
- Preview of the next question and the team layout.
- A panic option that cancels the current bonus.

## Setup flow for a large group
1. Host opens the projector page. No login is needed.
2. Host chooses a question set and settings, then creates the room.
3. Host opens the projector view. The lobby shows the room code and QR code.
4. Players scan the QR code and join.
5. Host presses Start when ready.
6. Game runs with the host controlling pace.

## Joining the room
Players scan the QR code on the projector, which opens the join screen with the code filled in. Or they open the player app, type the room code, and enter a display name. The player waits in the lobby until the host starts the game. Players cannot start the game and cannot join once it has started.