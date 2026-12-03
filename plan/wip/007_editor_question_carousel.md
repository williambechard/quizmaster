# 007 Editor Question Carousel and Search

Status: implemented and checked. Two manual checks remain in step G.

## Goal
Replace the vertical question list in the set editor with a carousel that shows one question at a time, add a search bar that filters questions, and remove reordering. Each game draws its questions in random order, so one set can serve many games.

Design references: `07_frontend_structure.md` (organisms, three-file rule), `12_content_pipeline.md` (question fields), `04_realtime_protocol.md` and `03_architecture.md` (game flow), `plan/wip/006_editor_ui_redesign.md` (the list and drag-and-drop this plan replaces).

## Why
Questions are asked in no fixed order, so reordering adds nothing. A long vertical list is hard to scan. Search helps an editor reach one question quickly. A set holds more questions than one game uses, so each game should draw a random selection in random order.

## Scope
In scope:
- Random order per game, in the backend. Each game takes a random subset of the set, in random order, using the same secure random source as the other game randomness.
- Remove drag-and-drop and the move logic from the set editor. Remove the `@dnd-kit` packages and their components.
- One question card at a time, with previous and next controls, a counter, and an add button.
- A search field above the carousel that filters questions, with a clear control.
- Tests for the shuffle, the filter rules, the carousel, and the search field.

Out of scope:
- Changing the question data model. The stored `position` stays as it is, and it sets the order the editor shows.
- Searching across sets. Search works within one set.
- Showing question numbers. The carousel counter shows the position in the current view, and the card has no number.

## Decisions (confirmed)
1. **Random order.** Each game shuffles the set's questions and then takes the number of rounds it needs. Shuffling uses the server's CSPRNG (`secureRandom`), the same source as the bonus draws.
2. **No question numbers.** The card title shows the question type. The carousel counter ("3 of 12", or "Showing 2 of 12" during search) is the only position display.
3. **Carousel controls.** Previous and next buttons, the counter, and the Left and Right arrow keys when focus is inside the carousel. No dot indicators.
4. **Add.** A "+ Add question" button adds a blank question at the end and moves the carousel to it.
5. **Editing.** The card in view is edited in place, with the existing fields and validation. Delete is in the card. After a delete, the carousel moves to the next question, or the previous one if the deleted question was last.
6. **Search fields.** The search matches the question text, every option text, the correct answer, and the type label. Matching is case-insensitive, and each word typed must appear somewhere in the question.
7. **Search results.** The counter changes to "Showing 2 of 12". The carousel moves through only the matches.
8. **Clearing.** A clear control inside the field empties it. Escape in the field also clears it.
9. **Edits during a search.** A card stays in view until the search text changes, so an edit that breaks the match does not make the card vanish.
10. **Empty results.** "No questions match 'xyz'. Clear the search to see all questions."

## Steps

### A. Design docs
- [x] `design/04_realtime_protocol.md` or `design/03_architecture.md`: state that each game draws a random subset of the set in random order, from the server's CSPRNG.
- [x] `design/07_frontend_structure.md`: the set editor uses a carousel with search, not a sortable list.
- [x] `design/12_content_pipeline.md`: editors do not reorder questions. Position follows creation order and sets the editor's view order only.

### B. Backend: random order per game (`backend/src/engine/questions/`)
- [x] `shuffleQuestions(questions, rng)`: pure Fisher-Yates shuffle. Returns a new array and leaves the input unchanged.
- [x] Tests: the output is a permutation of the input, the input is unchanged, the order follows the injected `rng`, and an `rng` that always returns 0.999 keeps the original order.
- [x] `gameSession.ts`: `questions = shuffleQuestions(deps.set.questions, rng).slice(0, deps.rounds)`.
- [x] Backend tests pass unchanged, since the test `rng` keeps the original order.
- [x] Integration test: two games from one set can start with different first questions when `rng` differs.

### C. Filter rules (`frontend-content-editor/src/lib/questionSearch.ts`)
- [x] `filterQuestions(questions, query)` returns the matches in their original order.
- [x] Tests: text, option, correct-answer, and type matches; multi-word; no match; empty query returns everything; case-insensitive.

### D. Molecules
- [x] `UISearchField`: text input with a clear control (antd `allowClear`) and Escape to clear. Shows the match count.
- [x] `UICarouselControls`: previous, next, and the counter. Disabled at the ends.
- [x] `UIQuestionCard`: remove the number from the title. Show the type.
- [x] Tests for each.

### E. Organism
- [x] `UIQuestionCarousel`: one `UIQuestionCard` at a time, the current index, arrow keys, add at the end, delete with the move rule in decision 5, and an empty state.
- [x] Tests: navigation, arrow keys, add moves to the new question, delete moves to a neighbour.

### F. Set editor and cleanup
- [x] `SetEditorScreen` uses `UISearchField` and `UIQuestionCarousel` in place of `UIQuestionList`. The search filters the list the carousel shows.
- [x] Remove `UIQuestionList`, `UISortableQuestion`, and the drag handle from `UIQuestionCard`.
- [x] Remove `@dnd-kit/core` and `@dnd-kit/sortable` from the editor package.
- [x] Update `design/09_guardrails.md` rule 3: the dnd-kit exception no longer applies.

### G. Verification
- [x] Typecheck, lint, format, tests, and build pass across the monorepo.
- [ ] Manual check on the deployed editor: search by question text, answer, and type; clear with the button and with Escape; add and edit a question; save.
- [ ] Manual check in a game: start two games from one set and confirm the question order differs.

## Follow-up changes after review
- [x] Carousel shows the centre card with up to two neighbours on each side. Cards are 30rem wide, with the neighbours offset by 70% of a card's width, so the outer cards fan out at the edges.
- [x] Question cards have a 2px border and a deeper shadow (`$shadow-lg`).
- [x] Drag across the carousel to move through the questions. A drag of 40px or more moves one card. Short movements still count as clicks.
- [x] A row of dots below the controls shows the position in the set. The centre dot is the largest, and dots shrink with distance from it. Each dot selects its question.
- [x] Previous and Next buttons are kept.
- [x] Per-question seconds and points removed from the editor, the CSV, and the data (migration `20261204000000_clear_question_timing.sql`, applied with `supabase db push`).
