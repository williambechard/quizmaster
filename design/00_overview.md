# 00 Overview

## Summary
A live, company-internal quiz game for large groups, up to about 200 players at once. Players answer true/false, multiple choice, and numeric questions on their phones or laptops. A large shared screen (projector) shows questions, timers, team standings, and bonus announcements. The game has a Mario Party feel: players belong to teams, teams earn points, and surprise bonuses change the standings during play.

## Goals
- Run a full quiz for up to 200 players with no install and no account.
- Keep the game fun and unpredictable through team scoring, streaks, and hidden bonuses.
- Let a host run the game from a projector screen, or let small groups play without a host screen.
- Make questions easy to add and reorder without touching code.
- Feel polished on phones, with animation and effects that stay smooth on mid-range devices. See `15_motion_and_effects.md`.

## Non-goals (v1)
- Question categories or rounds with different rules.
- Image or audio questions (later version; see `12_content_pipeline.md`).
- Player logins. Players join with a room code only.
- Public internet play. The game is for internal company use.
- Native mobile apps. Players use the mobile web browser.

## Key terms
| Term | Meaning |
|---|---|
| Room | One live game instance with a room code. Players join a room. |
| Special room | A room created from the projector display for a large group. The host configures it. |
| Standard room | An auto-created room for normal joiners. Starts when enough players have joined. |
| Team | A group of players inside a room. Teams earn points, not individuals. |
| Round | One question, from display to answer reveal. |
| Bonus event | A hidden or periodic award that changes team points. |
| Streak | Consecutive correct answers by one player. Increases that player's multiplier. |

## Related docs
- `01_game_rules.md`: question types, scoring, teams, bonuses, streaks
- `02_tech_stack.md`: technology choices
- `03_architecture.md`: how the pieces fit together
- `14_open_questions.md`: decisions still to confirm
