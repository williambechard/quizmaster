# 02 Tech Stack

## Summary
| Layer | Choice | Hosting |
|---|---|---|
| Front end | React + TypeScript, built with Vite | Vercel |
| Styling | SCSS modules with global design tokens | Vercel (built with front end) |
| Motion and effects | Motion (React animation library), canvas-confetti, CSS keyframes | Bundled with the front end |
| Back end | Node.js + TypeScript, Express for HTTP, Socket.IO for real-time | Render (free instance) |
| Real-time | Socket.IO over WebSockets | Render |
| Database and content | Supabase (PostgreSQL, Auth, Storage) | Supabase |
| Shared contracts | TypeScript package with event names and types | Used by both front end and back end |
| Testing | Vitest, React Testing Library, Supertest for HTTP | Local and CI |
| Auth | Supabase Auth with Google sign-in, for content editors only | Supabase |
| Lint and format | ESLint, Prettier, Stylelint | Local and CI |

## Why these choices
- **React + Vite:** Fast dev loop and simple static hosting on Vercel. Vite is preferred over Create React App, which is no longer maintained.
- **TypeScript everywhere:** Shared event types between client and server catch protocol mismatches at compile time.
- **Node + Socket.IO:** The server owns game state, so the logic is in one place and players cannot cheat through the client. Socket.IO handles reconnection, rooms, and fallback transports. It also supports rooms natively, which matches the room model.
- **Supabase:** Hosted PostgreSQL with auth and storage, so no database to run. Used for content and results, not live game state.
- **Vercel + Render:** Both support the setup directly. Render must run the Node server as a long-lived process because Socket.IO needs persistent connections. Vercel is for static front end only.
- **SCSS with tokens:** Keeps styling in one place, supports nested modules, and is readable for the team. Tokens are plain SCSS variables and maps, with CSS custom properties generated for runtime theming.

- **Motion and canvas-confetti:** Motion handles React-driven layout, enter and exit, and gesture animation. canvas-confetti draws particle bursts cheaply. See `15_motion_and_effects.md`.

## Rejected alternatives
- **Supabase Realtime for live game state:** Works, but puts game rules in database triggers or the client. Harder to test and to keep fair. Rejected for v1.
- **Serverless functions for game logic:** Cannot hold WebSocket connections or in-memory room state reliably. Rejected.
- **Next.js:** Adds server rendering we do not need. The projector and player views are client-driven. Rejected for v1.
- **Tailwind:** Conflicts with the requirement for one global token source and component SCSS files. Rejected.

## Constraints
- The Socket.IO server holds room state in memory. v1 runs as one Render instance. Multiple instances would need a Redis adapter, which is out of scope for now.
- Render free instances spin down after 15 minutes without inbound traffic and take about a minute to wake. Active rooms send a heartbeat (see `04_realtime_protocol.md` and `13_deployment.md`), so a room in progress keeps the instance awake.
- A spin-down or restart clears live state. Rooms are not restored after a restart in v1.
- The browser targets are current Chrome, Edge, Safari, and mobile Safari and Chrome.
