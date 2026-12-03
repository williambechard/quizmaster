# 14 Open Questions and Decisions

## Decided
| # | Topic | Decision | Doc |
|---|---|---|---|
| D1 | Player entry | Players join with a room code or QR code only for the MVP. Google sign-in is a stretch goal after the MVP. | 06, 11, 17 |
| D2 | Host login | None. Host controls use a `hostToken` issued when the room is created. | 06, 04 |
| D3 | Game modes | One mode only: event rooms created from the group dashboard. Auto-created standard rooms and the 15-second start rule are removed. | 00, 06 |
| D4 | Render plan | Free instance. Heartbeats from active rooms keep it awake. A spin-down clears live state, so the team warms the instance before each quiz. | 13 |
| D5 | Bonus visibility | The projector names the team and the bonus title. | 01, 11 |
| D6 | Image questions | Not in v1. | 00, 12 |
| D7 | Animation | Heavy use of motion and effects, governed by intensity levels and reduced motion. | 15 |
| D8 | Content editor sign-in | Google sign-in through Supabase Auth. Access is limited to active rows in the `editors` table. | 05, 13 |
| D9 | Team tiers | 2 teams for 2 to 40 players, 4 for 41 to 80, 6 for 81 to 120, 8 for 121 to 200. Teams hold up to 20 players, or 25 in the 8-team tier. | 01 |
| D10 | Game start | Only the host starts a game, once the lobby is ready. Players cannot start it. | 06 |
| D11 | Room capacity | 200 players per room. Larger groups are not planned. | 06 |
| D12 | Join logging | Every join attempt is logged with server time and outcome. Seats record the join time. IP addresses are stored only as keyed hashes. | 05, 06, 17 |

## Proposed, awaiting your decision
- **P2. Dashboard passcode.** Accept the v1 risk that anyone with the dashboard URL can create a room, or add a shared quiz-night passcode?
- **P3. Bonus pool.** Keep the five bonuses in `01_game_rules.md`? Checkpoints every 5 rounds?
- **P4. End screen names.** Show individual names and points at the end, or team totals only?
- **P5. Restart risk.** Accept that a server restart or spin-down clears live games in v1?
- **P6. Results in the editor.** Should past results be visible in the content editor app?
- **P7. Effects default.** Confirm medium for player phones and high for the projector.
- **P8. Editor roles.** Are `admin` and `editor` enough, or should editors be read-only?
- **P9. Retention.** Delete player-level results after 90 days, as proposed in `17_security.md`?

## Assumptions still in place
| # | Topic | Assumption | Doc |
|---|---|---|---|
| A1 | "Confidently incorrect" | Wrong answer submitted in the first third of the timer | 01 |
| A2 | Speed bonus | Small bonus scaled by answer time, capped in config | 01 |
| A3 | Streak multiplier | 1.5x at 3 in a row, 2x at 5, capped at 3x | 01 |
| A4 | Game start | The host starts the game manually from the dashboard | 06 |
| A5 | Real-time | Node server holds live state. Supabase stores content and results only. | 03 |
| A6 | Results | Saved to Supabase when a game ends | 05 |
| A7 | Language | TypeScript throughout, Vitest, React Testing Library | 02 |
| A8 | Question sets | One list per set, no categories. Editors do not reorder; position is creation order. | 05 |
| A9 | Rounds | Host picks X rounds. Each game draws X questions at random, in random order. | 01 |
| A10 | Projector privacy | Individual player names hidden on the projector during play | 11 |

## Known risks
- **Single free instance:** One Render instance handles all rooms. Load-test with 200 clients before the first live event.
- **Spin-down and restarts:** Clear live state. Mitigated by heartbeats, a warm-up before each quiz, and no deploys during quiz windows.
- **Motion on older phones:** Heavy effects can drop frames. Mitigated by the intensity levels and per-device defaults in `15_motion_and_effects.md`.
- **Room code as the only gate (MVP):** A photo of the projector shares the code with anyone. Lobby limits and rate limits reduce the risk. Google sign-in (stretch) closes the gap.
- **Confidence bonus fairness:** The first-third rule may need tuning after a pilot.
