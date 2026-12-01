# 01 Game Rules

## Question types
| Type | Player input | Scoring basis |
|---|---|---|
| True/False | Tap one of two options | Correct or incorrect |
| Multiple choice | Tap one of 2 to 4 options | Correct or incorrect |
| Numeric | Type a number | Correct if within the question's tolerance (default: exact match) |

Each question stores its type, text, options (where relevant), correct answer, time limit, and base point value. All values come from Supabase content, and defaults come from `/data` (see `05_data_model.md`).

## Game setup (set by the host before start)
- **Number of rounds:** The host picks X rounds. The quiz uses the first X questions from the selected question set, in order or shuffled (host choice).
- **Time per question:** Default from `/data/game.config`. The host can override it.
- **Team count:** Set automatically from player count (see Teams below). The host can override it in a special room.

## Pacing
Each round has two phases:
1. **Question phase:** The question shows on the projector and on player devices. A countdown timer runs. Players submit answers. The phase ends when the timer reaches zero or all players have answered, whichever comes first.
2. **Reveal phase:** The correct answer shows, along with the distribution of answers and points awarded. The reveal lasts a configured time (default 8 seconds). Then the next round starts automatically.

The host can pause, skip the reveal, or end the game early from the host controls.

## Teams
- Teams are created as players join, and the count is fixed when the game starts.
- Team count follows player-count tiers in `/data/game.config.json`. Proposed default tiers:

| Players | Teams | Max players per team |
|---|---|---|
| 2 to 40 | 2 | 20 |
| 41 to 80 | 4 | 20 |
| 81 to 120 | 6 | 20 |
| 121 to 200 | 8 | 25 |

- Team count is recalculated on each join or leave while the room is waiting. Joining a started room is not allowed (see `06_rooms_and_joining.md`).
- Players are assigned to the team with the fewest members at join time, so teams stay balanced.
- Team names and colors come from `/data/teams.config`. Each team has a name, color token, and emblem.

## Scoring
- **Correct answer:** Base points for the question, multiplied by the player's streak multiplier.
- **Speed bonus:** Correct answers earn a small bonus that scales with how quickly they were submitted. The bonus is capped and set in `/data/game.config`.
- **Team points:** Each player's points add to their team's total. Individual scores are visible on the player device but the leaderboard ranks teams.
- Wrong answers and no answers score 0.

## Streak multiplier
- A player's streak counts consecutive correct answers. A missed or wrong answer resets it to 0.
- Multiplier steps are defined in `/data/game.config`. Default: 3 correct in a row gives 1.5x, 5 gives 2x, and the cap is 3x.
- The multiplier applies to that player's points for the round. It is shown on the player device.

## Team bonuses
Bonuses are hidden from players. When a bonus is awarded, a banner pops up on the projector and on the affected team's devices. The projector names the team that earned the bonus, along with the bonus title. Bonuses are announced without warning, so players do not know when one will land. Each bonus has a definition in `/data/bonuses.config`.

| Bonus | Trigger | Award |
|---|---|---|
| Fastest Fingers | Team with the lowest average answer time in the last checkpoint window | Flat points |
| Most Confidently Incorrect | Team where the most players answered wrong within the first third of the timer | Flat points |
| Team Streak | Team where every active player answered correctly in one round | Points multiplier for the team in the next round |
| Comeback | Team in last place at a checkpoint | Points |
| Lucky Draw | Random team, chosen by the server's random number generator | Points |

Bonus pool and weights are configured in `/data/bonuses.config`. Each bonus has a frequency:
- **Checkpoint bonuses** are evaluated every X rounds (default X = 5) and at the end of the game.
- **Random bonuses** can trigger after any round, with a probability set in config.

"Confidently incorrect" means answered wrong early in the timer. The default is the first third of the timer. This is an assumption, see `14_open_questions.md`.

## Rooms and joining
Full details are in `06_rooms_and_joining.md`. Summary:
- **Standard room:** Players who join without a special code are placed in the open standard room. Once at least 2 players are present and 15 seconds have passed since the second player joined, any player in that room can press Start.
- **Special room:** Created from the projector display. The room code and QR code show on screen. The host sets rounds, timers, and other options, then starts the game manually.
- A room that has started does not accept new players. New joiners go into a new standard room.

## Ending the game
- The game ends after the final round. A final checkpoint bonus is evaluated, then the final team leaderboard shows.
- The host can end the game early. Early end still evaluates the final checkpoint.
- Results are written to Supabase (see `05_data_model.md`).
