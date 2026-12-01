# 11 Host and Projector Views

## Views overview
| View | Device | Who uses it | Login |
|---|---|---|---|
| Player | Phone or laptop browser | Every participant | None (name and room code) |
| Projector | Large screen, read-only | Shared display | None. Creating a special room returns the host token. |
| Host controls | Host's laptop or phone | Host | Host token from room creation |
| Content editor | Browser (`frontend-content-editor/`) | Content editors | Google sign-in through Supabase Auth, limited to active editors |

The projector and host controls may run on the same laptop in two windows, or on separate devices. The projector view is read-only. All control actions go through the host view.

## Player view
Screens, in order:
1. **Join:** Room code input (optional, pre-filled from URL or QR) and display name.
2. **Waiting:** Team assigned, list of players, Start button when the threshold is met.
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
- Create special room, with question set, rounds, time per question, and team override.
- Start game (special room), skip reveal, pause and resume, end game.
- Live counts: players joined, answers received for the current round.
- Preview of the next question and the team layout.
- A panic option that cancels the current bonus.

## Setup flow for a large group
1. Host opens the projector page. No login is needed.
2. Host chooses a question set and settings, then creates a special room.
3. Host opens the projector view. The lobby shows the room code and QR code.
4. Players scan the QR code and join.
5. Host presses Start when ready.
6. Game runs with the host controlling pace.

## Setup flow for small groups
Players open the public join page, enter a code or go to the standard room, and wait for the Start threshold. No host or projector is required. Settings use defaults from `/data`.
