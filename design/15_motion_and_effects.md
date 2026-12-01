# 15 Motion and Effects

## Goal
Make the game feel lively and polished on phones and on the projector. Motion is a core part of the experience. Team, bonus, and celebration moments should feel like a game show.

## Libraries
| Need | Tool |
|---|---|
| Layout animation, enter and exit, springs, gestures, reordering | Motion (`motion/react`) |
| Micro-interactions (press, hover, focus) | CSS transitions using motion tokens |
| Looping ambient motion (background drift, glow pulse) | CSS keyframes in `styles/motion/` |
| Confetti and particle bursts | canvas-confetti, plus a small custom canvas for effects it does not cover |
| Haptics | `navigator.vibrate` on Android where supported. Not available on iOS, so it is skipped there. |

Lottie is not included in v1.

## Effects catalog

### Player device
- **Answer tap:** Press squish and a ripple from the touch point.
- **Answer locked:** The chosen option gets a checkmark and the others settle back.
- **Correct answer:** Green burst with confetti and a pulsing glow on the card.
- **Wrong answer:** Short shake and red flash.
- **Countdown:** Ring that shrinks, with a pulse in the last 5 seconds.
- **Points:** Count-up from the old total to the new total.
- **Streak:** Flame indicator that grows and changes color as the multiplier rises.
- **Team color wash:** Background tints to the team color.
- **Bonus popup:** Spring bounce in, sparkle particles, auto dismiss.
- **Screen transitions:** Fade and slide between join, waiting, question, reveal, and end, using AnimatePresence.

### Projector
- **Ambient background:** Slow gradient drift and floating shapes.
- **Lobby:** Player chips pop in with a spring. Team columns fill as players join.
- **Question:** Text reveals word by word. Answer options stagger in.
- **Timer:** Large ring that shifts color toward the end.
- **Reveal:** Correct option glows and the others fade. Answer distribution bars grow.
- **Standings:** Team cards reorder with layout animation when positions change. Points count up.
- **Bonus takeover:** Full-screen flash, particle burst in the team color, the team name and bonus title slam in, then the screen returns.
- **End screen:** Fireworks over the podium.

### Host device
- Live counters tick and the status pill animates on state change. Kept minimal.

## Intensity levels
Set in `data/effects.config.json`.

| Level | Particles per burst | Simultaneous particle cap | Ambient loops | Typical use |
|---|---|---|---|---|
| high | 120 | 300 | on | Projector and capable laptops |
| medium | 60 | 150 | on, slower | Default on player phones |
| low | 20 | 40 | off | Low-end devices and data saver |
| reduced | 0 | 0 | off | OS reduced-motion setting. Fades and color changes only. |

Level selection:
1. If the OS requests reduced motion, use `reduced`.
2. If the device reports 4 or fewer CPU cores, or data saver is on, use `low`.
3. Otherwise use the default for the view: `high` on the projector, `medium` on player devices.

The host can change the projector's level from the host controls.

## Performance rules
1. Animate `transform` and `opacity`. Avoid animating `width`, `height`, `top`, `left`, or `box-shadow` every frame. Use an opacity-driven pseudo-element for glows.
2. Particles come from one shared budget. No component creates its own particle system.
3. Pause ambient loops when the tab is hidden.
4. Use `will-change` only on elements that animate continuously, and remove it when the animation stops.
5. Test each release on a mid-range Android phone and an iPhone that is about two years old. Target 55 frames per second or better during the question phase. If a device misses that, lower its default level.

## Code structure
- `ui/src/motion/presets.ts`: named springs and durations, read from `effects.config.json`.
- `ui/src/motion/useEffectsLevel.ts`: resolves the active level from config, device, and reduced-motion setting.
- `ui/src/motion/effectsBudget.ts`: shared particle budget and counter.
- `ui/src/motion/confetti.ts`: wraps canvas-confetti with the budget applied.
- `ui/src/styles/motion/`: keyframes and motion tokens for CSS.

Components use presets and `useEffectsLevel`. They do not set durations or particle counts themselves.

## Timing source
Durations, springs, and particle counts live in `data/effects.config.json`. A build step writes the durations into `styles/tokens/_motion.generated.scss` so CSS and TypeScript use the same values.

## Example components (three-file rule applies)
- **Atoms:** `UIRipple`, `UICountUp`, `UIConfettiBurst`, `UIGlow`
- **Molecules:** `UIPulseRing` (countdown), `UIStreakFlame`, `UIScoreTicker`, `UITeamCard`
- **Organisms:** `UIBonusTakeover`, `UIPodium`, `UIAnswerReveal`, `UIAmbientBackground`

## Test rules
- Presets resolve from the config file.
- `useEffectsLevel` returns `reduced` when reduced motion is requested and `low` on low-core devices.
- The particle budget never exceeds its cap.
- Components with effects render their final state when the level is `reduced`.
