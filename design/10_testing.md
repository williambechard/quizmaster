# 10 Testing and Quality

## Tools
| Area | Tool |
|---|---|
| Unit and component tests (client and server) | Vitest |
| Component rendering and interaction | React Testing Library with `@testing-library/user-event` |
| HTTP route tests | Supertest |
| Socket tests | Socket.IO client against a real test server on a random port |
| Lint (TypeScript) | ESLint with typescript-eslint |
| Lint (styles) | Stylelint, with a rule that blocks literal values outside tokens |
| Format | Prettier |
| Type check | `tsc --noEmit` in each package |

## What gets tested
| Layer | Test type | Requirement |
|---|---|---|
| Engine (scoring, streaks, team assignment, bonuses) | Unit | Every rule has a test, including edge cases (ties, zero players, cap reached) |
| Services (room manager, game session) | Unit with fake timers | Room lifecycle, host-only start, joins rejected after start, lobby timeouts |
| Transport | Integration with a real Socket.IO server | Valid and invalid payloads, host authorization, answer deadlines |
| Components | Component tests | Each component folder has a `.test.tsx` that covers rendering and user events |
| Pages | Smoke tests | Each page renders with mocked hooks |
| Motion | Unit | Presets resolve from `effects.config.json`. Intensity and reduced-motion settings disable the right effects. Particle budget never exceeds its cap. |
| Config | Unit | Each `/data` file loads, and invalid files fail with clear errors |
| End to end | Playwright (later) | One full game with 3 simulated players. Not required for v1 merge. |

## Test rules
1. Tests live next to the code they test, using the component folder rule for components.
2. Tests do not depend on each other or on execution order.
3. Timers use fake timers. No real waits longer than 100ms.
4. Engine tests use fixtures from `backend/src/engine/__fixtures__`, not live data.
5. A bug fix includes a test that fails before the fix.

## Load check
Before each release, run a simulated load of 200 socket clients joining one room, answering each round, and disconnecting one tenth of them mid-game. Target: no dropped state updates and server memory stays flat across the test.

## CI
- Runs on every pull request: lint, type check, unit and component tests, stylelint.
- Blocks merge on any failure.
- Coverage reported, no hard percentage target in v1. Engine coverage should be high because it is pure and cheap to test.

## Definition of done
- Code matches the design docs.
- Tests pass locally and in CI.
- Lint, format, and type check pass.
- The matching plan step is checked off in `plan/wip/`.
