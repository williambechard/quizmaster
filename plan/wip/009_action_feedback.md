# 009 Action Feedback

Status: implemented. Awaiting review in the browser.

## Goal
Every action that changes content or access shows a short notice saying what was done and whether it worked.

## Scope
In scope: Save, Publish, Unpublish, CSV import, creating a set, changing or adding an editor, and the validation warning on Save and Publish.
Out of scope: question edits that only change the screen (those save with Save), and the sign-in screen.

## Design
- `hooks/useFeedback.ts` holds a context and a hook. Screens and organisms call `notify(kind, text)` with kind `success`, `error`, or `warning`. Without a provider the call does nothing, so tests run without one.
- `UIFeedbackProvider` (organism) wraps the app in antd's `App` and shows each notice with antd `message`. The notice fades out on its own and does not block the page.
- Notices are written so the result is clear: "Saved.", "Not saved: <reason>", "Published. The game picks it up within a minute."

## Steps
- [x] Context and hook (`hooks/useFeedback.ts`).
- [x] `UIFeedbackProvider` organism with a test. Mounted in `App.tsx`.
- [x] Set editor: Save, Publish, Unpublish, and the validation warning.
- [x] CSV import result.
- [x] Sets: created set.
- [x] Editors: role and active changes, and the add-editor form.
- [ ] Browser check: each action shows one notice with the correct wording, and errors show the reason.
