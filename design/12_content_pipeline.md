# 12 Content Pipeline

## Goal
Editors can add and update quiz questions without a developer, and the game reads them reliably at start time.

## Ways to add content
1. **Admin page (primary):** A web form in the content editor app (`frontend-content-editor/`). Create and edit question sets and questions, and mark sets as active. Editors page through questions one at a time and can search them. Questions are not reordered.
2. **CSV import (bulk):** Upload a CSV with one question per row. The importer validates every row and shows errors before saving. Nothing is saved until the editor confirms.
3. **Supabase dashboard (fallback):** For emergencies only. Changes made here are not validated by the app, so they must follow the schema in `05_data_model.md`.

## CSV format
Columns:
`set_title, position, type, text, option_1, option_2, option_3, option_4, correct_answer, numeric_tolerance`

Rules:
- `type` is one of `true_false`, `multiple_choice`, `numeric`.
- For `true_false`, options are fixed to True and False. `correct_answer` is `True` or `False`.
- For `multiple_choice`, 2 to 4 options are required. `correct_answer` must match one option exactly.
- For `numeric`, `correct_answer` must be a number. `numeric_tolerance` defaults to 0.
- Per-question timing and points are not set in the editor or the CSV. The game settings and `/data/game.config.json` decide them (plan 007). Older files that still have `time_limit_seconds` or `base_points` columns import, and those columns are ignored.

## Validation
The same schema validates content from every route (form, CSV, API). Validation rules:
- Question text is required and at most 280 characters.
- Multiple choice options are unique and non-empty.
- Position values within a set are unique.
- A set needs at least 1 question to be marked active.

## Publishing
- A set is active or inactive. Only active sets appear in the host's set picker.
- A game uses the set's contents at the moment the game is created. Editing a set during a live game does not change that game.

## Editing rules
- Editors can edit any set they created. Admins can edit all sets.
- Deleting a set is a soft delete. Past game results keep their references.

## Images (later)
Not in v1. Confirmed as a later version, not v1. When added, images go to Supabase Storage and questions store a path. The server validates file type and size.
