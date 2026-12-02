# 005 Content Editor

Status: decisions confirmed (as recommended). Implemented and passing automated checks. Waiting on the migration, the Google provider setup, and the manual checks in step G.

## Goal
Let editors manage quiz content in `frontend-content-editor` without a developer:
- Sign in with Google (Supabase Auth). Only active rows in `editors` get access.
- Create, edit, reorder, and delete question sets and their questions, with validation that matches the game.
- Import questions from CSV with a preview and error report before anything is saved.
- Publish or unpublish a set. The backend picks up changes within 60 seconds.
- Admins manage the editor list. Every change to editors and sets is recorded in `audit_log`.
- Editors can view past results (read-only).

Design references: `12_content_pipeline.md` (formats, validation, publishing), `05_data_model.md`, `17_security.md` (sign-in, RLS, audit, secrets), `13_deployment.md` (Google provider setup, Vercel).

## Scope
In scope:
- Google sign-in, session guard, sign-out.
- Question set list, set editor, question form per type, reorder, delete.
- CSV import with dry-run preview.
- Publish and unpublish.
- Editors screen (admin only).
- Audit trail through database triggers.
- Read-only results list.
- Tests for each screen and for the shared validation rules.

Out of scope:
- Image questions (v1 excludes them).
- Google Workspace domain check (`hd` claim). Recorded as a stretch item. Editor access is controlled by the `editors` allowlist.
- Editing a set while a game using it is running. The game keeps its snapshot.
- Deleting sets used by past games. Deletion is a soft delete (`is_active` false, not visible in the list).

## Decisions to confirm before implementation
1. **Roles.** Keep `admin` and `editor`, as in the migration. Admins manage any set and the editor list. Editors manage only sets they created.
2. **Publishing.** A set is live when `is_active` is true. The backend reads only active sets. Recommendation: publish requires at least one question, and the backend already validates each set on load.
3. **CSV import.** Same columns as `12_content_pipeline.md`. Import creates a new set or replaces the questions of an existing set you own, by slug. Nothing is saved until the preview shows no errors and you confirm.
4. **Audit trail.** Recommendation: database triggers on `editors`, `question_sets`, and `questions` insert into `audit_log`. The editor app cannot write `audit_log` directly, so the trigger is the only path and cannot be skipped by the client.
5. **Results view.** Recommendation: include a read-only results list (games, team results, join log). Editors can read these tables under the existing policies.
6. **Hosted-domain check.** Recommendation: defer. The allowlist is the control for now. The `hd` check stays on the stretch list.

## Steps

### A. Database (`supabase/migrations/`)
- [ ] Trigger function `audit_change()` (security definer, fixed search path). Writes one `audit_log` row per insert, update, or delete on `editors`, `question_sets`, and `questions`, with the actor from `auth.uid()` and the changed slug or email.
- [ ] Attach the trigger to the three tables. Test that an editor cannot insert or delete `audit_log` rows.
- [ ] Add a view or policy so the editor can read the question counts per set without reading answers they do not own.

### B. Shared validation (`shared/`)
- [ ] Question input schema for the form: the same rules as `questionSetSchema`, with field-level error messages keyed by question position.
- [ ] CSV parser and row schema (columns from `12_content_pipeline.md`). Returns the parsed rows and a list of row-level errors.
- [ ] Tests: each rule in both schemas, a valid CSV, and CSV errors (bad type, missing option, answer not in options, duplicate position).

### C. Editor app: auth (`frontend-content-editor/`)
- [ ] Supabase client in the browser using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` only.
- [ ] Google sign-in with PKCE. `SignInScreen`.
- [ ] Session guard: after sign-in, read the user's `editors` row. No active row means sign out and show "not authorised".
- [ ] Sign-out button in the app header.
- [ ] Tests: guard redirects signed-out users, and a user with no active editor row is signed out.

### D. Editor app: sets and questions
- [ ] `QuestionSetsScreen`: list of sets the editor can see, with status (live or not), question count, and actions (open, publish, unpublish, new set).
- [ ] `QuestionSetEditorScreen`: title, question list with move up and down, add, delete, and an edit form per question type. Inline validation messages.
- [ ] Save writes through Supabase with the editor's session, so RLS applies. Show the database error when a write is refused.
- [ ] Publish requires at least one question (decision 2).
- [ ] Tests for create, edit, reorder, delete, and publish.

### E. Editor app: CSV import
- [ ] `CsvImportScreen`: choose a file, see the parsed rows, see row errors. Confirm is disabled while any row has an error.
- [ ] Import creates the set or replaces the questions of a set the editor owns (decision 3). Replacement runs in one transaction through a database function, so a failure leaves the old questions in place.
- [ ] File size limit: 1 MB and 500 rows (from `17_security.md`). Refuse larger files before parsing.
- [ ] CSV cells that start with `=`, `+`, `-`, or `@` are kept as text. Nothing is evaluated.
- [ ] Tests: valid file, file with errors (confirm disabled), oversized file, formula-looking cell.

### F. Editor app: admin and results
- [ ] `EditorsScreen` (admins only): list editors, add by Google email, change role, deactivate. Non-admins are redirected.
- [ ] `ResultsScreen` (decision 5): games list, then a game's team and player results. Read-only.
- [ ] Tests: admin-only redirect, and results rendering.

### G. Verification
- [ ] Typecheck, lint, format, tests, and build pass for the editor app and for `shared/`.
- [ ] RLS check on the dev project with three accounts (anon, an active editor, an inactive editor): anon reads nothing, the active editor can edit their own set but not another editor's set, and the inactive editor is blocked. Record the results in the plan.
- [ ] Audit check: a publish and an editor change each produce an `audit_log` row.
- [ ] Manual run: create a set by CSV, publish it, and confirm the backend loads it within 60 seconds.
- [ ] Google provider set up as in `13_deployment.md`. Redirect URLs include the editor app's Vercel URL and `localhost`.

## Risks
- **Lockout.** If the only admin is deactivated, nobody can manage editors. Mitigation: the first admin is seeded by hand, and the UI refuses to deactivate the last active admin.
- **Partial imports.** Replacing questions must be atomic. Mitigation: database function in one transaction, tested with a failing row.
- **Stale game data.** A game uses the set it started with, so editing mid-game is safe.
- **Session storage.** Supabase keeps the session in the browser. The strict CSP in `vercel.json` limits the impact of script injection.

## Done when
Every step is checked, the decisions above are confirmed, the RLS and audit checks are recorded, and the plan is moved to `plan/completed/`.

## Status
Implemented:
- A. Migration `20261203000000_editor_support.sql`: audit triggers on editors, question sets, and questions; a trigger that stops the last active admin from being removed; `claim_editor()` to link a signed-in user to their editor row; `current_editor_role()`; and `replace_questions()`, which replaces a set's questions in one transaction under the caller's permissions.
- B. Shared: CSV parser and importer (same rules as the game, 1 MB and 500-row limits), row conversion, and tests (18 shared tests pass, including the content tests).
- C. Sign-in with Google (PKCE), session check against `editors`, sign-out, and a sign-in screen for non-editors.
- D. Set list with status and owner, new set, set editor (title, questions, type-specific fields, reorder, remove, validation with the game's schema, save, publish and unpublish).
- E. CSV import with a preview, a row-level error list, a button that stays off while any row is wrong, and replacement of questions for sets the editor may change.
- F. Editor list for admins, and a read-only results view.

Deviations:
1. Sets are not soft-deleted. Unpublish is the way to take a set out of play.
2. The CSV `set_title` becomes the set title, and the short name is typed in the import screen. Re-importing with the same short name replaces that set's questions, if the editor may change it.
3. There is no separate question-count view. The set list uses the question count that RLS already allows.
4. Screen tests cover sign-in, the set list, the set editor's ownership rule, question fields, CSV import gating, and results. The editor list has no screen test yet.
5. Audit rows for editor changes come from the database triggers. Sign-in linking (`claim_editor`) also writes an audit row when it links an editor to their account.

Still to do (step G):
- Apply the migration: `supabase db push`. It is a new file, `20261203000000_editor_support.sql`.
- Add the first admin in the SQL editor: `insert into public.editors (email, role) values ('<your Google email>', 'admin');`
- Set up the Google provider as in `13_deployment.md`, with the editor app's Vercel URL and localhost as redirect URLs.
- RLS check with three accounts (anonymous, active editor, inactive editor), and the audit check.
- Manual run: create a set by CSV, publish it, and confirm the backend loads it within a minute.