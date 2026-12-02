# 000 Project Scaffolding

## Goal
Create the monorepo skeleton described in `design/16_project_structure.md`. Every app and package builds, tests, and lints with no feature code. This gives later plans a working base to build on.

Design references: `16_project_structure.md`, `07_frontend_structure.md`, `08_styling_tokens.md`, `10_testing.md`, `13_deployment.md`, `17_security.md`.

## Scope
In scope:
- Root workspace config, shared tooling, and CI.
- Empty but valid folders for `shared/`, `ui/`, `data/`, `backend/`, the three frontends, and `supabase/`.
- Health check endpoint on the backend and an app shell in each frontend.
- Environment variable examples.

Out of scope (later plans):
- Game engine, scoring, and bonuses.
- Socket.IO event handlers.
- Real screens and components beyond placeholders.
- Supabase tables, RLS policies, and auth setup.
- Deployment to Vercel and Render.

## Steps

### A. Root workspace
- [x] Create `package.json` with `"private": true` and npm workspaces: `data`, `shared`, `ui`, `backend`, `frontend-player`, `frontend-group-dashboard`, `frontend-content-editor`.
- [x] Add root scripts that run across workspaces with `--if-present`: `build`, `lint`, `typecheck`, `test`.
- [x] Add `tsconfig.base.json` with strict mode.
- [x] Add `eslint.config.mjs` with TypeScript rules, bans on `dangerouslySetInnerHTML`, `innerHTML`, and `document.write`, and import boundary rules.
- [x] Add `.prettierrc.json` and `.editorconfig`.
- [x] Add `.stylelintrc.json` that flags literal colors, pixel sizes, and font sizes outside `ui/src/styles/tokens/`.
- [x] Add `.nvmrc` with Node 22.
- [x] Add `.github/workflows/ci.yml` with lint, format check, typecheck, test, build, `npm audit --audit-level=high`, and a gitleaks secret scan. Actions are pinned to commit SHAs and set `permissions: contents: read`.

### B. shared/
- [x] Create `shared/package.json` and `shared/tsconfig.json`.
- [x] Create `shared/src/index.ts` with public exports only.
- [x] Create module folders `events/`, `payloads/`, `state/`, `domain/`, `config/`.
- [x] Add tests for config schemas (`schemas.test.ts`, 5 tests).

### C. ui/
- [x] Create `ui/package.json` and `ui/tsconfig.json`.
- [x] Create `ui/src/styles/tokens/` with `_index.scss` and one file per token group from `08_styling_tokens.md`.
- [x] Create `ui/src/styles/base/_reset.scss` and `ui/src/styles/index.scss`.
- [x] Create `ui/src/motion/` with `presets.ts`, `useEffectsLevel.ts`, `effectsBudget.ts`, `confetti.ts`.
- [x] Create `ui/src/components/atoms/`, `molecules/`, `organisms/` with `.gitkeep`.
- [x] Create `ui/src/index.ts` with public exports only.

### D. data/
- [x] Create `game.config.json`, `teams.config.json` (8 teams), `bonuses.config.json` (5 bonuses), `effects.config.json`, `branding.config.json`, `copy.config.json`.
- [x] Create `data/README.md`.
- [x] Create `data/blocklist.json` as an empty array.
- [x] Add `data/package.json` as workspace package `@quiz/data` (see Deviations).

### E. backend/
- [x] Create `backend/package.json`, `backend/tsconfig.json`, `backend/src/index.ts`, and `backend/src/app.ts`.
- [x] Create `backend/src/config/loadConfig.ts`, which validates every `data/*.json` file. Startup fails with the file name and failing fields.
- [x] Add `GET /health` returning `200` and `{ "status": "ok" }`. `x-powered-by` is disabled, helmet is enabled, and `trust proxy` is 1.
- [x] Add CORS allowlist from `CORS_ORIGINS`. Localhost is allowed only in development.
- [x] Refuse to start when a required variable is missing. The error names the variable and never prints a value.
- [x] Create `backend/.env.example`.
- [x] Add tests: `env.test.ts` (3), `loadConfig.test.ts` (1), `health.test.ts` (5).

### F. frontend-player/, frontend-group-dashboard/, frontend-content-editor/
- [x] Create `package.json`, `tsconfig.json`, and `vite.config.ts` with path aliases and `server.fs.allow` for the repo root.
- [x] Create `index.html`, `src/main.tsx`, `src/app/App.tsx`, `src/app/routes.tsx`.
- [x] Create the folders from `16_project_structure.md` with `.gitkeep` files.
- [x] Import `@quiz/ui/styles` once in `main.tsx`.
- [x] Create `.env.example`. The content editor also has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- [x] Add a smoke test that renders `App` (one per frontend).
- [x] Add `vercel.json` with the security headers from `17_security.md`.

### G. supabase/
- [x] Create `supabase/config.toml` (hand-written placeholder, see Deviations).
- [x] Create `supabase/migrations/` with a `.gitkeep` marker.
- [x] Create `supabase/seed.sql` with a comment only.

### H. Environment and secrets check
- [x] No `.env` file is present. Only `.env.example` files are added.
- [x] No frontend bundle contains `SERVICE_ROLE` or `service_role`. Checked in the built `dist` folders.
- [x] `package-lock.json` is present and is used by `npm ci`.

## Verification
- [x] `npm ci` succeeds from a clean `node_modules`.
- [x] `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run test`, and `npm run build` pass. Re-run after a clean install.
- [x] `npm audit --audit-level=high` reports 0 vulnerabilities.
- [x] Stylelint was checked with a probe file. It flags `#ff0000` and `12px`, and it accepts token variables.
- [x] Backend starts with a valid environment, and `GET /health` returns `200` with no `X-Powered-By` header.
- [x] Backend refuses to start when `SUPABASE_URL` is missing, and the error names the variable.
- [ ] Each frontend dev server starts and renders its placeholder route. Not run in this session: the tool environment blocks long-running dev servers. Run `npm run dev --workspace @quiz/frontend-player` (and the other two) locally to confirm.
- [ ] CI passes on a pull request to `main`. Pending the commit and pull request.
- [x] `git status` shows no `node_modules`, `dist`, or `.env` files.

## Deviations from the plan as written
1. **ESLint 10 instead of eslint-plugin-react.** `eslint-plugin-react` does not support ESLint 10, and ESLint 9 is out of support. The `react/no-danger` rule is replaced by a `no-restricted-syntax` rule that bans `dangerouslySetInnerHTML`, `innerHTML`, and `document.write`.
2. **`data/` is a workspace package (`@quiz/data`)** instead of an `@data` path alias. JSON files are imported by package name, which works in Vite, TypeScript, and Node without extra alias setup. `design/16_project_structure.md` is updated to match.
3. **The backend runs with `tsx` in production** (`npm run start --workspace backend`) and has no compiled output. Switch to a bundled build in a later plan if cold start time becomes a problem on Render.
4. **`noUncheckedSideEffectImports` is off in the frontend tsconfig files,** so `import "@quiz/ui/styles"` type-checks. CSS imports are the only side-effect imports the apps use.
5. **`supabase/config.toml` is hand-written** because the Supabase CLI is not installed here. Run `supabase init` later to replace it with the full default.
6. **The CSP `connect-src` uses wildcards** (`*.onrender.com`, `*.supabase.co`). Tighten to the exact production hostnames in the deployment plan.
7. **Local Node is 20.19.5.** `.nvmrc` pins 22 for Render and CI, and the tooling runs on both.

## Done when
Every box above is checked, the work is committed to `main` through a pull request, and this file is moved to `plan/completed/`.
