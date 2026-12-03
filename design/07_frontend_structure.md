# 07 Frontend Structure

The full folder trees are in `16_project_structure.md`. This doc sets the rules that apply to every frontend.

## Goals
- Separation of concerns: rendering, state, data access, and game rules live in different places.
- Atomic design for components: atoms, molecules, organisms.
- Each component is self-contained in its own folder.
- No code spaghetti: a component file should be readable in one screen.

## Apps and packages
| Location | Purpose |
|---|---|
| `frontend-player/` | Player screens: join, waiting, question, reveal, end |
| `frontend-group-dashboard/` | Projector screens and host controls |
| `frontend-content-editor/` | Question sets, questions, CSV import, editor access |
| `ui/` | Shared design system: tokens, components used by two or more apps, motion |
| `shared/` | Event contracts, payload and state types, validation schemas |

## Screens
- A screen is a page-level component. Screens live in `screens/`, one folder per screen.
- Screens follow the three-file rule below.
- Screens compose organisms and call hooks. They hold no gameplay logic.
- Routing lives in `app/routes.tsx`. Screens do not link to each other by hardcoded paths outside that file.

## Component naming
- Prefix each component name with `UI` followed by its role, for example `UIButton`, `UITimer`, `UILeaderboard`.
- Folder name and file name are identical.
- One component per folder. A helper used only by one component gets its own folder next to it, not a nested folder.

## Atomic levels
| Level | Definition | Examples |
|---|---|---|
| Atoms | Single element, no child components with logic | `UIButton`, `UIText`, `UIBadge`, `UIIcon`, `UIProgressBar` |
| Molecules | 2 to 4 atoms working together | `UIAnswerOption`, `UIPlayerChip`, `UICountdown`, `UIRoomCodeCard` |
| Organisms | Full sections of a screen | `UIQuestionPanel`, `UILeaderboard`, `UIBonusBanner`, `UIJoinForm` |

Where a component lives:
- In `ui/` if two or more apps use it, or if it is generic design-system code.
- In the app's `components/` if only that app uses it.

## Three-file component rule
Every component folder contains exactly:
1. `Name.tsx`: component logic and markup. Keep logic small. Move complex logic into a hook or a `lib/` helper.
2. `Name.test.tsx`: tests for that component's behavior.
3. `Name.scss`: styles. Uses tokens only (see `08_styling_tokens.md`).

Rules:
- No inline styles. No CSS-in-JS.
- No gameplay logic in components. Components display state and send intents.
- Components receive data through props. Only screens and organisms that need live data call hooks.

## Third-party component libraries
- The shared design system is custom. A third-party component library may be used only where this doc names it.
- Ant Design (antd v6) is allowed in `frontend-content-editor` only, and only inside `components/molecules/` and `components/organisms/` (plan 006). Screens and atoms do not import antd. An ESLint rule enforces this.
- Antd's own internal styles are an exception to the component rules in `09_guardrails.md`. Our code still uses no inline styles and no CSS-in-JS.
- Projector and player views do not use antd. Their controls and motion are custom, so touch targets, game effects, and reduced motion follow `08` and `15` directly.
- The set editor shows one question at a time in a carousel with a search field. It does not use drag-and-drop (plan 007).

## Separation of concerns
| Concern | Location |
|---|---|
| Rendering | `components/` in an app, or `ui/components/` |
| Screen composition and routing | `screens/` and `app/` |
| Live data and socket connection | `hooks/` and `services/` |
| HTTP, Supabase, and file calls | `services/` |
| Pure formatting and time math | `lib/` |
| Animation presets and effect control | `ui/src/motion/` (see `15_motion_and_effects.md`) |
| Gameplay rules | `backend/src/engine/` only |
| Tunable values | `data/` only |

## Tension to be aware of
The component rule keeps logic in `Name.tsx`. Complex logic should move out to `hooks/` or `lib/`, so the component stays small. A component file should not grow past about 150 lines. If it does, split it into molecules.

## Imports
- Use the path aliases defined in `16_project_structure.md`: `@quiz/ui`, `@quiz/shared`, `@quiz/data/*`, and the app-local aliases.
- Components import tokens through `@quiz/ui` styles. They do not import each other's SCSS.
- Screens do not import SCSS for components.
