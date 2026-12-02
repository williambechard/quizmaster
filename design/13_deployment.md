# 13 Deployment

## Environments
| Environment | Front end | Server | Database |
|---|---|---|---|
| Local | Vite dev server | Node dev server | Supabase local or a dev project |
| Staging | Vercel preview | Render (staging service) | Supabase dev project |
| Production | Vercel production | Render (free instance) | Supabase production project |

## Repository layout for deploy
The repo has four deployable or shared parts:
- `frontend-player/` deploys to Vercel as a static site.
- `frontend-group-dashboard/` deploys to Vercel as a static site.
- `frontend-content-editor/` deploys to Vercel as a static site.
- `backend/` deploys to Render as a Node web service.
- `shared/`, `ui/`, and `data/` are consumed by the apps and are not deployed separately.

## Vercel
- Three Vercel projects from this repo: `frontend-player`, `frontend-group-dashboard`, and `frontend-content-editor`.
- Root directory: the app folder for each project. Enable "Include source files outside of the Root Directory" so `ui/`, `shared/`, and `data/` are available.
- Install from the repo root so npm workspaces resolve. Set the install command in project settings and confirm it on the first preview deploy.
- Build command: `npm run build` in the app folder. Output: `dist`.
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SERVER_URL`.
- Preview deployments are created for every pull request.

## Render
- Service type: Web Service. Runtime: Node.
- Root directory: repo root, so the workspace lockfile and all packages are present.
- Build command: `npm ci && npm run build --workspace backend`.
- Start command: `npm run start --workspace backend`.
- Instance: free. It spins down after 15 minutes with no inbound traffic and takes about a minute to wake. Active rooms keep it awake with heartbeats (see `04_realtime_protocol.md`). A spin-down during a game clears live state, so heartbeats are required.
- Health check path: `/health`.
- Environment variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `CORS_ORIGINS` (Vercel domains), `NODE_ENV`, `JOIN_LOG_HASH_KEY`.
- WebSocket support is on by default. CORS is restricted to the Vercel domains.

## Supabase
- Two projects: dev and production.
- Migrations live in the repo and are applied with the Supabase CLI. Manual edits to production are not allowed.
- Auth: Google sign-in through Supabase Auth. Setup:
  1. Create a Google OAuth client in Google Cloud Console. Set the authorized redirect URI to the Supabase callback URL shown in the Supabase Auth settings.
  2. Enable the Google provider in Supabase and enter the client ID and secret there. Keep the secret out of the repo.
  3. Add the Vercel production and preview URLs and `localhost` to the Supabase redirect allow list.
  4. Seed the `editors` table with the first admin's Google email.
  Access is controlled by the `editors` table, not by the Google account alone (see `05_data_model.md`).
- Backups: enabled on the production project.

## Secrets
- Set in Vercel and Render dashboards only.
- The service role key lives only on the server. It never reaches the browser.
- `.env.example` files in each package list the required names with empty values.

## Release steps
1. Merge to main after CI passes.
2. Apply any Supabase migrations to production.
3. Deploy the server on Render and wait for the health check.
4. Deploy the client on Vercel.
5. Run the smoke check: create a room, join with a second device, start, answer one round, end.

## Rollback
- Vercel: promote a previous deployment.
- Render: redeploy a previous commit.
- Supabase: migrations are forward-only. Fix forward with a new migration.

## Quiz night checklist
- [ ] Open the server health URL about 5 minutes before the quiz so the instance is awake.
- [ ] Confirm the projector shows the room code and the host controls link opens on the host device.
- [ ] Run one test round with two devices.
- [ ] Do not deploy during a quiz window.
