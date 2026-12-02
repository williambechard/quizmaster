# Game configuration (`data/`)

Every value a designer or host might want to tune lives here as JSON. Code never hardcodes these numbers.

| File                       | Controls                                                                                | Read by                         | Takes effect                              |
| -------------------------- | --------------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------- |
| `game.config.json`         | Question timers, points, team tiers, streaks, checkpoints, room limits, retention       | Backend, validated at startup   | Next server start                         |
| `teams.config.json`        | Up to 8 teams: name, color token, emblem                                                | Backend and dashboard           | Next server start and next frontend build |
| `bonuses.config.json`      | Bonus definitions, points, probabilities                                                | Backend                         | Next server start                         |
| `effects.config.json`      | Motion timings, springs, effect intensity levels                                        | `ui/` and build step            | Next frontend build                       |
| `branding.config.json`     | Title, app label, logo key                                                              | All apps                        | Next frontend build                       |
| `copy.config.json`         | User-facing text                                                                        | All apps                        | Next frontend build                       |
| `blocklist.json`           | Display names that are not allowed                                                      | Backend join check              | Next server start                         |
| `sample-question-set.json` | Placeholder quiz (13 questions, mixed types) until the content platform loads real sets | Tests now, content loader later | Next server start once loaded             |

## Editing rules

- Keep the JSON valid. The backend refuses to start on a bad config and prints the file and field that failed.
- Do not put secrets here. Secrets live in environment variables (see `design/17_security.md`).
- `$comment` keys are ignored by the code. Use them for notes.
- Team tiers must be in ascending `maxPlayers` order.
- Colors are referenced by token name (for example `team-1`), never by hex value.
- After changing a file, run `npm run test --workspace backend` to check that the config still loads.
