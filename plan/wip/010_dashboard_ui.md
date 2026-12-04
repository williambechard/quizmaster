# 010 Dashboard UI

Status: proposed. Decisions below are awaiting confirmation. Nothing is implemented yet.

## Goal
Bring `frontend-group-dashboard/` to the same visual style as the content editor: Ant Design components themed through the shared bridge (`ui/src/theme/`), the same tokens, the same atomic structure and three-file rule.

Design references: `11_host_and_projector_views.md` (projector and host controls), `07_frontend_structure.md` (third-party libraries), `15_motion_and_effects.md` (projector motion), `plan/wip/006_editor_ui_redesign.md` (the editor redesign this copies).

## Why this needs a decision
The dashboard app has two surfaces with different needs:

| Surface | Screens and components | Who uses it | Needs |
|---|---|---|---|
| Host controls | CreateRoomScreen, LobbyScreen, UIHostControls, UIRoomCodeCard, UIPlayerRow | The host at a laptop or phone | Forms, buttons, lists. Fits antd well. |
| Projector | UIQuestionPanel, UIRevealPanel, UIBonusTakeover, UIEndPanel | Shown on a large screen, read from a distance | Very large type, motion and effects, no controls. Antd's default look and sizes fight this. |

Earlier I recommended antd only for the editor and host controls, with the projector kept custom. The request is to give the whole dashboard the antd style, so the projector needs a decision.

## Proposed split (recommended)
1. **Host controls use antd.** CreateRoom, Lobby, host controls, room code card, and player rows move to antd components (Form, Button, Table or List, Card, Tag, Input, Select, Segmented). They get the same theme bridge and layout patterns as the editor.
2. **The projector keeps custom components, on the same tokens.** Its colours, spacing, typography scale, and motion come from the same token files as the rest of the app, so it reads as the same product. Antd is not used on the projector, so the large type and effects are not fought.
3. **The bundle stays lean for the projector.** Host-only screens are loaded only on the host routes, so the projector view does not download antd's form and table code. Routes are split with `React.lazy`.

## Alternative (not recommended)
Use antd for the projector too, with `ConfigProvider` sizes scaled up. The effects in `15_motion_and_effects.md` would still be custom, and antd would add weight to the screen that most needs a fast first paint. Chosen only if you want one library everywhere.

## Scope (under the split)
In scope:
- Host screens and components rebuilt on antd, using the same theme bridge as the editor.
- Projector components restyled to the shared tokens (colours, type scale, spacing). No structural change.
- Route-level code splitting so the projector does not load antd form or table code.
- Tests for each component that changes.

Out of scope:
- Changes to the game rules, the socket events, or the backend.
- New projector effects or animation changes.
- Dark theme.

## Steps (after confirmation)
- [ ] Route split: host routes and projector routes in separate lazy chunks. Measure the projector bundle before and after.
- [ ] Install antd and the `ui` theme wiring in the dashboard. Add `UIThemeProvider` (copy from the editor) and a dashboard `App.tsx` wrapper.
- [ ] Host atoms and molecules on antd: room code card, host controls, player row.
- [ ] Host screens: CreateRoom and Lobby.
- [ ] Projector: restyle question, reveal, bonus takeover, and end panels to the shared tokens. Keep their motion and layout.
- [ ] Feedback notices for host actions (start, next, end, pause), using the same `UIFeedbackProvider` as the editor.
- [ ] Browser check on the Vercel preview: host at laptop width and phone width, projector at 1920 wide.

## Questions
1. Confirm the split: antd for host controls, custom projector on shared tokens?
2. Should the host controls stay usable on a phone (the host may use one)?
3. Do you want the projector to match the editor's colours and type scale, or keep a distinct big-screen look?

## Update: findings and decisions (you asked to proceed with the recommendations)

### Finding: the route split needs a layout decision first
- The projector panels (question, reveal, bonus takeover, end) render inside `LobbyScreen`, the host page, using the host socket. Splitting by route alone would not separate the projector code from the host code.
- The backend has no projector role. Any screen that shows the game state connects with the host token today. Making a true read-only projector connection would be a backend change, so it is a separate plan.

### Recommended structure (no backend change)
1. `/room/:code` (host): the lobby, player list, start button, and host controls, on antd. The host sees a link to open the projector.
2. `/room/:code/screen` (projector): the question, reveal, bonus, and end panels, full screen, custom components on the shared tokens. It reads the room with the same host token in the URL fragment, and shows no controls.
3. Both routes are lazy-loaded (`React.lazy`), so each one downloads only what it uses. Antd form and table code stays out of the projector bundle.

Trade-off: during a game the host no longer sees the question on the same page. They open the projector window (or a second tab) to see it.

### Animation and gameshow libraries (projector and player)
| Need | Library | Notes |
|---|---|---|
| Layout animation, enter and exit, springs | `motion` | Already in `ui/`. React 19 supported. |
| Count-up scores and timers | `react-countup` 6.5.3 | Supports React 19. `react-countup-animate` 1.1.2 declares React 18.2 only, so it would need an override. Not recommended. |
| Particle bursts and ambient particles | `@tsparticles/react` 4.6.0 with `@tsparticles/slim` 4.6.0 | Slim build keeps the bundle small. Needs `@tsparticles/engine` 4.6.0. |
| Confetti bursts | `canvas-confetti` 1.9.4 | Already in `ui/`. |
| Looping and reveal effects | CSS keyframes in `ui/src/styles/motion/` | No library. |

Every effect follows `design/15_motion_and_effects.md`: the effects budget from `data/effects.config.json`, reduced motion turns looping effects off, and low-end devices get fewer effects.

### Next steps (waiting on your confirmation of the structure above)
- [x] Confirm the two-route structure (confirmed: proceed with the recommendation, with fairness rules below).
- [x] Route split and lazy loading. The projector is /room/:code/screen, a lazy chunk of about 6 kB. The shared entry chunk is about 650 kB before any antd code, mostly the socket client and shared UI code.
- [x] Fairness: the host window warms the projector chunk on mount, and the host holds Start until any projector it opened reports ready (lib/projectorSignal.ts, same-origin BroadcastChannel). The first question is server-timed, so the question appears at the same server moment on every screen once everything is loaded.
- [x] Player app: the question, reveal, and end screens are lazy chunks (1 to 2.5 kB each). JoinRoute preloads them on mount, so they are cached before the first question. The chunks are small, so the gain is mostly removing a download wait on the first question.
- [ ] Host screens on antd.
- [ ] Projector panels on shared tokens, with `react-countup`, `motion`, and tsparticles added to the projector route only.

## Progress: host screens on antd (done)
- [x] antd and icons added to the dashboard. The theme and notice providers are copies of the editor's, because ui/ cannot depend on antd. Keep the copies in step, or move them to a shared antd package later.
- [x] Host routes load in a HostLayout with the theme and notices. The projector route does not, so it has no antd code.
- [x] Host screens lazy-loaded: CreateRoomScreen (about 48 kB gzip with antd), LobbyScreen. The entry chunk is about 241 kB gzip, mostly the socket client and shared code.
- [x] Host components on antd: UIHostControls, UIRoomCodeCard, UIPlayerRow, and the create-room and lobby screens.
- [x] Dashboard CSP allows inline styles, as in the editor.
- [ ] Host action notices (start, next, pause, end), using the notice provider.
- [x] Projector panels restyled on shared tokens: dark stage, large display type, option cards, answer bars, team points count-up, bonus and end panels. Entry motion is CSS keyframes and turns off under reduced motion.
- [ ] Particle bursts (tsparticles) deferred. Not installed, because no projector screen uses them yet. Add them with the bonus or end effect when that is chosen.
- [ ] Lint fix: the host screens' literal spacing values now use `$space-*` tokens (they had failed `npm run lint` since the host work).
- [x] Player app: game screens are lazy and preloaded on mount (see the earlier entry). Effect libraries are not used in the player yet.
- [x] Deployed: dashboard (`quizmaster-dashboard.vercel.app`) and player (`quizmaster-player.vercel.app`) to production. Both return 200 on their routes.
- [ ] Browser checks by the user: host at laptop and phone widths, projector at 1920 wide, and the player preload on a slow connection.
