# 09 Guardrails

These rules apply to every change. When a rule conflicts with a deadline, the rule wins and the conflict is raised.

## Code structure
1. **Separation of concerns.** Rendering, state, data access, and game rules are in separate folders. See `07_frontend_structure.md` and `03_architecture.md`.
2. **Atomic components.** Components are atoms, molecules, or organisms. No component reaches across levels with its own data access.
3. **Three-file component rule.** Each component folder has `Name.tsx`, `Name.test.tsx`, and `Name.scss`, and nothing else unless a documented exception is added to these docs. Exceptions: third-party component libraries that `07_frontend_structure.md` names (antd in the editor) render their own internal styles. Drag-and-drop position (dnd-kit's `transform` and `transition`, in the editor's sortable question) is set as an inline style at runtime, because the value changes on every pointer move. Our code still uses no other inline styles and no CSS-in-JS.
4. **No spaghetti.** Files stay focused. Functions do one thing. Components stay under about 150 lines. Modules have one reason to change.
5. **Pure engine.** Gameplay rules in `backend/src/engine/` are pure functions with no I/O. They are tested without a server.
6. **No cross-layer imports.** Transport does not call the database. Components do not call Supabase. Engine does not import services.

## Configuration
7. **Tunable values live in `/data`.** Timers, points, team sizes, bonus definitions, copy, and branding are never hardcoded in code.
8. **Config is validated at startup.** Invalid config stops the server with a clear error.
9. **No secrets in `/data` or in code.** Secrets come from environment variables. `.env` files are never committed.

## Styling
10. **Tokens only.** Component SCSS uses tokens. No literal colors, sizes, or font values outside `styles/tokens/`. The theme bridge (`ui/src/theme/`) is the one JavaScript file that holds token values for third-party libraries, and a test keeps it in sync with the tokens.
11. **Global style, one reference.** Adding a value means adding a token, not a one-off.
12. **BEM class names,** scoped to the component.

## Security
13. **Server is authoritative.** Clients never decide scores, timers, or team results.
14. **Correct answers never leave the server before reveal.** The payload builder strips them.
15. **Validate all input.** Every socket and HTTP payload is validated against a schema (Zod or equivalent) before use.
16. **Row Level Security on Supabase.** Only active editors (from the `editors` table) write content. Sign-in is Google through Supabase Auth. Players have no write access.
17. **Host actions need the host token.** Host events are rejected unless they carry the `hostToken` issued at room creation. The server checks its hash.
18. **Rate limit joins and answers.** See `04_realtime_protocol.md`.
19. **Dependencies are pinned** in the lockfile. New dependencies need a reason in the PR description.

## Quality
20. **Tests for every component** and every engine rule. See `10_testing.md`.
21. **Lint and format must pass** before merge.
22. **No dead code or commented-out blocks** in merged code.
23. **No unrequested features.** Work follows the plan in `plan/`. New ideas go into `14_open_questions.md` or a new plan.

## Accessibility and usability
24. **Mobile first** for player views. Tap targets are at least `$size-touch-target`.
25. **Projector views** are readable at distance. Text minimums are in `08_styling_tokens.md`.
26. **Keyboard and screen-reader basics** for host controls and the content editor.

## Motion and effects
27. **Effects budget.** Particle counts, animation counts, and intensity come from `data/effects.config.json`. Components do not set their own limits.
28. **Transform and opacity for looping and per-frame animation.** Layout-changing animation is limited to one-time transitions.
29. **Reduced motion is honored.** When the OS requests reduced motion, particles and looping effects turn off. Fades and color changes still show.
30. **Low-end devices get fewer effects.** The default intensity drops on devices with few CPU cores or data saver enabled.

## Process
31. **Plans drive work.** Implementation follows a numbered plan in `plan/wip/`. Completed steps are checked off as they are finished.
32. **Design changes update the docs first.** If behavior changes, the matching design doc changes in the same change.
