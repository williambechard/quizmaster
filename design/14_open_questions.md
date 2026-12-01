# 14 Open Questions and Decisions

## Decided
| # | Topic | Decision | Doc |
|---|---|---|---|
| D1 | Player login | None. Players join with the room code or QR code. | 06, 11 |
| D2 | Host login | None. Host controls use a `hostToken` issued when the special room is created. | 06, 04 |
| D3 | Employee gating | None in v1. Anyone with the room code can join. | 06 |
| D4 | Render plan | Free instance. Heartbeats from active special rooms keep it awake. A spin-down clears live state, so the team warms the instance before each quiz. | 13 |
| D5 | Bonus visibility | The projector names the team and the bonus title. | 01, 11 |
| D6 | Image questions | Not in v1. | 00, 12 |
| D7 | Animation | Heavy use of motion and effects, governed by intensity levels and reduced-motion. | 15 |
| D8 | Content editor sign-in | Google sign-in through Supabase Auth. Access is limited to active rows in the `editors` table. | 05, 13 |
| D9 | Team tiers | 2 teams for 2 to 40 players, 4 for 41 to 80, 6 for 81 to 120, 8 for 121 to 200. Teams hold up to 20 players, or 25 in the 8-team tier. | 01 |
| D10 | Standard room start | Any one player in the room can press Start once 2 or more players are present and 15 seconds have passed since the second player joined. | 06 |

## Proposed, awaiting confirmation
1. **Standard room auto-start:** Should a standard room start on its own after a longer wait, if nobody presses Start? Currently the room waits.
2. **Bonus pool:** Keep the five bonuses in `01_game_rules.md`? Checkpoints every 5 rounds?
3. **End screen names:** Show individual names and points at the end, or team totals only?
4. **Room capacity:** 200 per room. Should larger groups be split into several special rooms?
5. **Restart risk:** Accept that a server restart or spin-down clears live games in v1?
6. **Results in admin:** Should past results be visible in the admin area?
7. **Effects default:** Confirm the default level for player phones (medium) and the projector (high).
8. **Editor roles:** Two roles, `admin` and `editor`. Is that enough, or should editors be limited to read-only?

## Assumptions still in place
| # | Topic | Assumption | Doc |
|---|---|---|---|
| A1 | "Confidently incorrect" | Wrong answer submitted in the first third of the timer | 01 |
| A2 | Speed bonus | Small bonus scaled by answer time, capped in config | 01 |
| A3 | Streak multiplier | 1.5x at 3 in a row, 2x at 5, capped at 3x | 01 |
| A4 | Special room start | Host starts manually | 06 |
| A5 | Real-time | Node server holds live state. Supabase stores content and results only. | 03 |
| A6 | Results | Saved to Supabase when a game ends | 05 |
| A7 | Language | TypeScript throughout, Vitest, React Testing Library | 02 |
| A8 | Question sets | One ordered list per set, no categories | 05 |
| A9 | Rounds | Host picks X rounds, which uses the first X questions in the set | 01 |
| A10 | Projector privacy | Individual player names hidden on the projector during play | 11 |

## Known risks
- **Single free instance:** One Render instance handles all rooms. Load-test with 200 clients before the first live event.
- **Spin-down and restarts:** Clear live state. Mitigated by heartbeats, a warm-up before each quiz, and no deploys during quiz windows.
- **Motion on older phones:** Heavy effects can drop frames. Mitigated by the intensity levels and per-device defaults in `15_motion_and_effects.md`.
- **Open access by room code:** Anyone with the code can join. Joins are rate limited. Names are not shown on the projector during play.
- **Confidence bonus fairness:** The first-third rule may need tuning after a pilot.
