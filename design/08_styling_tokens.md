# 08 Styling and Design Tokens

## Principle
All visual values live in one place: `ui/src/styles/tokens/`. Component SCSS references tokens. Component SCSS never defines its own colors, sizes, spacing, font sizes, or shadows as literal values.

## Token files
```
styles/
  tokens/
    _index.scss       # forwards all token files
    _colors.scss      # palette and semantic colors
    _spacing.scss     # spacing scale
    _typography.scss  # font families, sizes, weights, line heights
    _radius.scss      # border radii
    _shadow.scss      # elevation
    _motion.scss      # durations and easings
    _breakpoints.scss # responsive widths
    _z-index.scss     # layering
    _size.scss        # fixed component sizes (touch targets, icon sizes)
  base/
    _reset.scss
    _typography.scss  # global element styles using tokens
  index.scss          # global entry point, imported once in main.tsx
```

## Token scales
| Token | Examples | Notes |
|---|---|---|
| `$space-1` to `$space-12` | 4px, 8px, 12px, 16px, 24px, 32px... | One scale, no arbitrary values |
| `$font-size-xs` to `$font-size-display` | 12px to 72px | Projector needs the large end |
| `$font-weight-regular`, `-medium`, `-bold` | | |
| `$radius-sm`, `-md`, `-lg`, `-pill` | | |
| `$color-brand-*`, `$color-neutral-*`, `$color-success`, `$color-danger`, `$color-warning` | | Palette |
| `$color-team-1` to `$color-team-8` | | Mapped from `teams.config.json`. One color per possible team. |
| `$color-text-primary`, `$color-surface`, `$color-background` | | Semantic |
| `$motion-fast`, `$motion-base`, `$motion-slow` | | Durations, generated from `data/effects.config.json` (see `15_motion_and_effects.md`) |
| `$size-touch-target` | 48px minimum | Mobile tap target |
| `$size-projector-*` | Larger scale for the big screen | Used only by projector components |

Projector typography and spacing use the same tokens with larger values set in `_typography.scss` and `_spacing.scss` under a `projector` map. The component does not know it is on a projector. The page sets a theme class, and the token values change.

## Theming
- Tokens are SCSS variables for build-time use.
- Colors and theme values are also exposed as CSS custom properties on `:root`, so themes can switch at runtime (for example, a dark projector theme).
- Team colors come from `teams.config.json` and map to `$color-team-*`. The build step generates the mapping.
- Third-party component libraries get their theme from the theme bridge in `ui/src/theme/`. The bridge is the only JavaScript that holds token values. A test reads the SCSS token files and fails if a bridge value does not match its token. Antd v6 (editor only) reads the bridge through `ConfigProvider` (plan 006).

## Rules
1. Component SCSS uses `@use "tokens" as *;` and nothing else for values.
2. No hex colors, pixel sizes, or font sizes outside `tokens/`. A linter enforces this (Stylelint rule set, see `10_testing.md`).
3. If a value is needed and no token fits, add a token. Do not add a one-off value to a component.
4. Use relative units (`rem`) for font sizes and spacing through the tokens, so user zoom works.
5. Class names follow BEM: `.ui-button`, `.ui-button__label`, `.ui-button--primary`.
6. Each component's style is scoped by its class name. No global selectors in component files.
7. Use `:focus-visible` for keyboard focus styles. Do not remove focus outlines without a replacement.
8. Animation durations, easings, and keyframes come from the motion tokens in `styles/motion/`. Component files do not define their own keyframes.

## Example
```scss
@use "tokens" as *;

.ui-button {
  padding: $space-3 $space-5;
  font-size: $font-size-md;
  border-radius: $radius-md;
  min-height: $size-touch-target;
  background: $color-brand-primary;
  color: $color-text-on-brand;
  transition: background $motion-fast;

  &:focus-visible {
    outline: 3px solid $color-focus;
    outline-offset: 2px;
  }
}
```

## Accessibility
- Minimum contrast ratio of 4.5:1 for text, 3:1 for large text and UI elements. Token colors are checked against this.
- Projector text should be readable from 10 metres. Minimum body size on projector is `$font-size-lg`.
