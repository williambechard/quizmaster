# 16 Project Structure

## Overview
The project is one repository with npm workspaces. It has three deployable apps, two shared packages, and one folder of tunable data. Each deployable has its own folder, and shared code exists in one place only.

Repo root: `c:\Users\ury2o\Quiz`

```
Quiz/
  backend/                    Node server for Render: HTTP API, Socket.IO, game engine
  frontend-player/            React web app for players on phones and laptops
  frontend-group-dashboard/   React app for the projector and host controls
  frontend-content-editor/    React app for editors: question sets, questions, CSV import, editor access
  shared/                     Shared contracts: event names, payload types, state types, schemas
  ui/                         Design system: tokens, atoms, molecules, organisms, motion
  data/                       Tunable config as JSON, read by all apps
  supabase/                   Migrations, seed data, RLS policies (Supabase CLI layout)
  design/                     Design docs
  plan/                       Implementation plans (wip and completed)
  .github/workflows/          CI pipeline
  package.json                npm workspaces root and shared scripts
  tsconfig.base.json          Shared TypeScript settings
  eslint.config.mjs           Lint rules, including import boundaries
  .stylelintrc.json           Blocks literal style values outside tokens
  .prettierrc.json
  .editorconfig
  .gitignore
```

## Deployable and shared parts

| Folder | Type | Deploys to | Notes |
|---|---|---|---|
| `backend/` | App | Render (Node web service) | Long-running process for Socket.IO |
| `frontend-player/` | App | Vercel project | Static build |
| `frontend-group-dashboard/` | App | Vercel project | Static build. Projector and host controls |
| `frontend-content-editor/` | App | Vercel project | Static build. Question sets and editor access, behind Google sign-in |
| `shared/` | Package | Not deployed | Imported by backend and both frontends |
| `ui/` | Package | Not deployed | Imported by both frontends |
| `data/` | Config | Not deployed | Read at build time by frontends, at start by backend |
| `supabase/` | Database | Supabase CLI | Applied to dev and production projects |

Why the apps are separate: the projector and host run live games with no sign-in. The content editor needs Google sign-in, has different users, and changes on a different schedule. Keeping it separate means a bug in the content tools cannot break a live game, and the projector bundle does not ship admin code. Shared pieces still live in `ui/` and `shared/`.

## Dependency rules
Only these imports are allowed:

| Folder | May import |
|---|---|
| `backend/` | `shared/`, `data/` |
| `frontend-player/` | `ui/`, `shared/`, `data/` |
| `frontend-group-dashboard/` | `ui/`, `shared/`, `data/` |
| `frontend-content-editor/` | `ui/`, `shared/`, `data/` |
| `shared/` | Nothing in the repo |
| `data/` | Nothing (JSON) |

Not allowed:
- `backend/` importing from any frontend or from `ui/`.
- Any frontend importing from another frontend.
- `ui/` importing from `shared/` or from any app.
- Any app reaching into another app's `src/`.

ESLint import boundary rules enforce this in CI.

## Where code goes
- **`ui/`:** Tokens, generic components, and motion code. Also any component used by two or more frontends. A component used by only one app stays in that app's `components/`.
- **`shared/`:** Anything both sides of the wire must agree on: event names, payload types, state types, and the zod schemas that validate them. Backend-only logic stays out of `shared/`.
- **`data/`:** Values a designer or host would tune. Never code.
- **`backend/src/engine/`:** Gameplay rules. Pure functions only.

## Path aliases
| Alias | Resolves to |
|---|---|
| `@quiz/shared` | `shared/src` |
| `@quiz/ui` | `ui/src` |
| `@quiz/data/*` | `data/*` (JSON config files, imported by package name) |
| `@app/*`, `@screens/*`, `@components/*`, `@hooks/*`, `@services/*`, `@config/*`, `@lib/*` | Folders inside the current frontend `src/` |

Workspace packages (`@quiz/shared`, `@quiz/ui`, `@quiz/data`) resolve through npm workspace links, so no alias is needed for them. App-folder aliases are set in each frontend's `tsconfig.json` (`paths`) and `vite.config.ts` (`resolve.alias`).

## backend/

```
backend/
  src/
    index.ts                  Entry point: starts the HTTP and Socket.IO server
    app.ts                    Builds the server objects. No side effects, so tests can import it.
    config/                   Loads /data files and validates them with schemas from shared/
    transport/
      http/
        routes/               health, room creation, content reads
        middleware/           auth-free checks, rate limits, error handling
      socket/
        handlers/             roomHandlers.ts, answerHandlers.ts, hostHandlers.ts
        middleware/           payload validation, host token check
    services/
      rooms/                  room manager, lifecycle, join rules, heartbeat tracking
      game/                   game session, round timers, checkpoints
      results/                writes results to Supabase
    engine/                   Pure game rules. No I/O.
      scoring/
      streaks/
      teams/
      bonuses/
      views/                  Strips correct answers before sending state to clients
      __fixtures__/          Sample games for tests
    data/
      supabase/               Client setup
      repositories/           questions, editors, results
    security/                 Host token generation and hashing, rate limit store
    lib/                      Small helpers: time, injected random source
  tests/
    integration/              Socket and HTTP tests against a real server on a random port
  .env.example
  package.json
  tsconfig.json
```

Notes:
- Each engine rule lives in its own file with a test next to it, for example `engine/scoring/scoreAnswer.ts` and `engine/scoring/scoreAnswer.test.ts`.
- Randomness comes from an injected source, so bonus tests are repeatable.
- `services/` coordinates work and holds no rules. Rules belong in `engine/`.

## shared/

```
shared/
  src/
    events/                   Event names for client to server and server to client
    payloads/                 Payload types and their zod schemas
    state/                    Room state, round state, and team score types
    domain/                   Question, team, and bonus key types
    config/                   zod schemas for each /data file. Types are inferred from them.
    index.ts                  Public exports only
```

## ui/ (design system)

```
ui/
  src/
    styles/
      tokens/                 Design tokens (see 08_styling_tokens.md)
      base/                   Global reset and typography
      motion/                 Keyframes and motion tokens for CSS
      index.scss              Global entry, imported once per frontend
    components/
      atoms/
        UIButton/
          UIButton.tsx
          UIButton.test.tsx
          UIButton.scss
      molecules/
      organisms/
    motion/
      presets.ts              Named springs and durations from effects.config.json
      useEffectsLevel.ts
      effectsBudget.ts
      confetti.ts
    index.ts                  Public exports only
```

## frontend-player/

```
frontend-player/
  index.html
  vite.config.ts
  src/
    main.tsx                  Mounts the app
    app/
      App.tsx
      routes.tsx              Route table
      providers/              Socket and theme providers
    screens/                  One folder per screen. Each follows the three-file rule.
      JoinScreen/
        JoinScreen.tsx
        JoinScreen.test.tsx
        JoinScreen.scss
      WaitingScreen/
      QuestionScreen/
      RevealScreen/
      EndScreen/
    components/               Components used only by this app
      atoms/
      molecules/
      organisms/
    hooks/                    useRoomState, useCountdown, useSession
    services/                 Socket client, session storage
    config/                   Typed access to /data, parsed with schemas from shared/
    lib/                      Pure helpers
  public/
  package.json
  tsconfig.json
  .env.example
```

## frontend-group-dashboard/

```
frontend-group-dashboard/
  index.html
  vite.config.ts
  src/
    main.tsx
    app/
      App.tsx
      routes.tsx              Projector and host routes
      providers/
    screens/
      projector/
        LobbyScreen/
        QuestionScreen/
        RevealScreen/
        StandingsScreen/
        EndScreen/
      host/
        CreateRoomScreen/
        HostControlsScreen/
    components/               Components used only by this app
      atoms/
      molecules/
      organisms/
    hooks/
    services/                 Socket client
    config/
    lib/
  package.json
  tsconfig.json
  .env.example
```

## frontend-content-editor/

```
frontend-content-editor/
  index.html
  vite.config.ts
  src/
    main.tsx
    app/
      App.tsx
      routes.tsx              Editor routes. Every route except sign-in needs a session.
      providers/              Supabase auth provider
      guards/                 Redirects signed-out users and users not in the editors table
    screens/
      SignInScreen/
      QuestionSetsScreen/
      QuestionSetEditorScreen/
      CsvImportScreen/
      EditorsScreen/          Admin only: manage who can edit
    components/               Components used only by this app
      atoms/
      molecules/
      organisms/
    hooks/                    useSession, useQuestionSet
    services/                 Supabase auth and content calls, CSV parsing
    config/
    lib/
  package.json
  tsconfig.json
  .env.example
```

Screens here follow the same three-file rule. Question validation runs through schemas in `shared/`, so the editor and the backend reject the same bad input.

## data/

```
data/
  game.config.json            Timers, tiers, streaks, room limits
  teams.config.json           Up to 8 teams: name, color token, emblem key
  bonuses.config.json         Bonus definitions and frequencies
  effects.config.json         Motion timings, intensity levels, particle budgets
  branding.config.json        Title, logo key, app label
  copy.config.json            User-facing text
  README.md                   What each file controls and how to edit it safely
```

Frontends and the backend import these JSON files by package name (`@quiz/data/<file>`). Both validate them against schemas in `shared/`.

## supabase/

```
supabase/
  config.toml                 Supabase CLI settings
  migrations/                 Versioned schema and RLS changes, forward only
  seed.sql                    Sample question set for local development
```

## Root files
| File | Purpose |
|---|---|
| `package.json` | Workspaces list and scripts that run across all workspaces |
| `tsconfig.base.json` | Strict TypeScript settings and path aliases |
| `eslint.config.mjs` | Lint rules and import boundary rules |
| `.stylelintrc.json` | Rule that blocks literal colors, sizes, and fonts outside tokens |
| `.prettierrc.json`, `.editorconfig` | Formatting |
| `.gitignore` | Ignores `node_modules`, `dist`, and every `.env` file except `.env.example` |
| `.github/workflows/ci.yml` | Runs lint, typecheck, and tests for every workspace on each pull request |

Root scripts run across workspaces, for example `npm run test --workspaces --if-present`.

## Naming conventions
- Component folders and files are PascalCase and match: `UIButton/UIButton.tsx`.
- Other modules are camelCase: `scoreAnswer.ts`.
- Folders that are not components are lowercase or kebab-case: `frontend-player`, `engine`.
- Tests sit next to the code they test, using `.test.ts` or `.test.tsx`.
- Barrel `index.ts` files only in package entry points (`shared/src`, `ui/src`).
- Environment variable names are `VITE_` prefixed for frontends and unprefixed for the backend.
