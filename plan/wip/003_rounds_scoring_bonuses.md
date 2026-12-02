# 003 Rounds, Scoring, and Bonuses (DRAFT, not started)

Status: implemented and passing automated checks. The manual browser run is still open (see Status).

## Goal
Run a full game after the host starts it:
- Load a question set and play the chosen number of rounds, in order.
- Each round has a timed question phase, then a reveal with the answer distribution and points.
- Score answers with base points, a speed bonus, and streak multipliers. Score teams, not individuals.
- Award team bonuses at checkpoints and at random, announced without warning.
- End with a final standing, and save results.

Design references: `01_game_rules.md` (question types, pacing, scoring, streaks, bonuses), `04_realtime_protocol.md` (round and reveal events), `11_host_and_projector_views.md`, `15_motion_and_effects.md` (reveal and bonus effects), `17_security.md` (answers never sent before reveal).

## Scope
In scope:
- Question set loader for `data/sample-question-set.json`, behind a repository interface so the Supabase loader can replace it.
- Dashboard: pick a set and the round count before creating the room.
- Round engine: question phase, deadline, reveal, next round, end. Timers use server time.
- Answer validation and scoring for all three question types.
- Streaks, team points, checkpoint bonuses, random bonuses, and the final standing.
- Player, projector, and host views for question, reveal, bonus, and end.
- Result write to an in-memory results store, with the same interface the Supabase writer will use.

Out of scope:
- Supabase persistence of games, results, and question sets (persistence plan).
- Image questions (v1 excludes them).
- Google sign-in (stretch).
- Answer-time analytics beyond what scoring needs.

## Decisions (confirmed: all recommended values)
1. **Question order.** Recommendation: first X questions in set order, as `01` says. Shuffle is available later as a setting.
2. **Speed bonus formula.** Recommendation: linear. A correct answer at time 0 gets the full cap (`speedBonusCap`, 50), at the deadline gets 0. Rounded down.
3. **Numeric answers.** Recommendation: correct when `|answer - correctAnswer| <= tolerance`. Tolerance 0 means exact.
4. **Unanswered and wrong answers.** Score 0, reset the streak. Confirmed by `01`.
Implementation note: a correct answer uses the streak after it is counted, so the third correct answer in a row already earns 1.5x.
5. **Streak rules.** `01` says 1.5x at 3 in a row, 2x at 5, capped at 3x. Confirm the multiplier applies to base points only, not to the speed bonus. Recommendation: base points only.
6. **Confidence window.** `01` defines "most confidently incorrect" as a wrong answer in the first third of the timer. Recommendation: keep it.
7. **Team bonus winners on ties.** Recommendation: all tied teams get the points.
8. **Bonus announcements to the projector.** Recommendation: the projector names the team and the bonus title (already decided, D5). Player devices show the bonus only to that team.
9. **Results.** Recommendation: in-memory until the persistence plan. The final standing is shown on the projector.
10. **Round pacing.** Reveal length comes from `game.config.json` (8 seconds). Host can skip the reveal. Confirm this is enough control for the first live run.

## Steps

### A. Shared contracts (`shared/`)
- [ ] Add round, answer, reveal, score, bonus, and game-end payloads and types. Add `game:` and `round:` events from `04_realtime_protocol.md`.
- [ ] Views that the server sends to each audience: a player view (their own answer and points, no correct answer during the question), a projector view (question, answer counts, correct answer only in the reveal), and a host view (counts and the next question).
- [ ] Tests for schema strictness and for the correct-answer field being absent in the question view.

### B. Backend: question loading (`backend/src/data/` and `backend/src/services/game/`)
- [ ] `QuestionSetRepository` interface with `getSet(id)` and `listSets()`. First implementation reads `data/sample-question-set.json`.
- [ ] Validate the set with `questionSetSchema` on load. A bad set is refused with a clear message.
- [ ] Tests: loads the sample set, refuses a set with an invalid answer.

### C. Backend: engine (`backend/src/engine/`), pure rules
- [ ] `scoreAnswer`: correct or not for each question type, the speed bonus (decision 2), the streak multiplier (decision 5). Returns points and the reason.
- [ ] `updateStreak`: increments on correct, resets otherwise, returns the multiplier from `game.config.json`.
- [ ] `checkpointDue(round, interval)` and `selectRandomBonuses(rng, config)` with an injected random source.
- [ ] `checkpointBonus`: fastest fingers (lowest average answer time for the window), most confidently incorrect (most players wrong inside the confidence window), comeback (last-place team at the checkpoint), team streak, lucky draw. Each returns the winning team IDs (decision 7).
- [ ] Tests: each rule with fixed inputs. Boundaries at 0 seconds, the deadline, the confidence window edge, and ties.

### D. Backend: game session (`backend/src/services/game/`)
- [ ] `GameSession` created from a started room: picks the first X questions, freezes the team layout, and holds round state.
- [ ] Round lifecycle: `question` (deadline set from server time), `reveal` (after the deadline or when all connected players have answered), `next`, `end`. Pausing and skipping the reveal are host actions.
- [ ] Answer acceptance: player in the game, current round, question phase, before the deadline, one answer per round. Late and duplicate answers are logged and ignored.
- [ ] Reveal scores the round, updates streaks, team totals, and runs checkpoints when due.
- [ ] Timers use injected clock and timers. Tests use a fake clock.
- [ ] Results writer (in-memory) with the same method shape the Supabase writer will use.

### E. Backend: transport
- [ ] Socket events: `answer:submit`, `host:next`, `host:skip-reveal`, `host:pause`, `host:resume`, `host:end`. Validated, host events checked against the host token.
- [ ] Each audience gets only its own view. Correct answers are never in an event before the reveal (checked by a test that inspects every outbound payload).
- [ ] Bonus announcements include the winning team and the bonus title.
- [ ] Heartbeat continues during the game (`client:heartbeat`), since Render sleeps without traffic.

### F. Frontend: player app
- [ ] `QuestionScreen`: question text, options or number input, countdown from the server deadline, submit. Shows "answer locked" after submitting.
- [ ] `RevealScreen`: whether the player was right, points, streak and multiplier, team points.
- [ ] `BonusBanner`: shown only to the team that won a bonus, then dismissed.
- [ ] `EndScreen`: final team placing and the player's own total.
- [ ] Tests for each screen with the correct and incorrect states.

### G. Frontend: group dashboard
- [ ] Create-room screen: question set picker (lists the loaded sets) and the round count (default from config, capped at the set size).
- [ ] `QuestionScreen` (projector): question, large countdown, answer options without the correct marker, live answer count.
- [ ] `RevealScreen` (projector): correct answer, distribution bars, points per team.
- [ ] `StandingsScreen` (projector): team leaderboard after each checkpoint and at the end.
- [ ] Host controls on the lobby screen become the game controls: next, skip reveal, pause, resume, end.
- [ ] Tests for each screen.

### H. Verification
- [ ] Typecheck, lint, format, tests, and build pass.
- [ ] Engine rules have boundary tests (decisions 2, 3, 5, 6, 7).
- [ ] Payload test: no correct answer appears in any event before the reveal.
- [ ] Integration test: a full game of three rounds with three players runs to the end with the expected final team totals.
- [ ] Manual run in two or three browser windows, recorded in this plan. Not possible in the authoring environment without a browser.

## Risks
- **Timing.** Phones with bad clocks. Mitigated by server deadlines and countdowns from the offset (`04_realtime_protocol.md`).
- **Balance.** Bonus values and multipliers may need tuning after a pilot. All values are in `data/`.
- **Scope.** This plan is large. If it grows past one session, split into 003a (engine and backend) and 003b (screens).

## Done when
Every step is checked, the decisions above are confirmed, the manual run is recorded, and the plan is moved to `plan/completed/`.

## Status
Implemented: shared contracts; pure rules for scoring, streaks, team bonuses, and standings; question set loading from `data/sample-question-set.json`; the game session driven by a clock that the server ticks; a game service; Socket.IO answer and host-control events; the room creation route that takes a set ID; a question set list endpoint; and player and dashboard screens for question, reveal, bonus, and end.

Automated results: lint, formatting, typecheck, build, and `npm audit --audit-level=high` pass. Tests pass: backend 98 (including a full two-round game over Socket.IO and a check that no correct answer appears before the reveal), shared 12, player 13, dashboard 13, editor 1.

Deviations and implementation notes:
1. A correct answer uses the streak after it is counted (decision 5 note).
2. Team streak awards its flat `points` from `bonuses.config.json`, not a multiplier. `01_game_rules.md` describes a multiplier, but the config file gives flat points, and I followed the config.
3. Bonus announcements go to everyone with the winning team's ID. Player screens filter on that ID, so the banner shows only to the winning team. This is a client-side filter, not a server-side one.
4. The projector has no separate standings screen. Standings appear in the reveal at checkpoints, and the end panel shows the final order.
5. Host "next" reveals the current question if it is still open, and moves to the next round if the reveal is showing.
6. Pausing re-sends the round view with `paused` set. Resuming shifts the deadline by the time spent paused.
7. Results are kept in memory, as decided.

Still open:
- Manual check (step H): run the backend, the dashboard, and two or three player windows locally, play a short game, and record the result here. Not possible without a browser.
- The question set picker shows only the sample set until the content platform loads real sets.
