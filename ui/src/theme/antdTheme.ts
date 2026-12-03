/**
 * Theme values for third-party component libraries (design/08_styling_tokens.md).
 *
 * This is the only JavaScript that holds token values. Each value must equal the
 * SCSS token named in its comment. antdTheme.test.ts reads the SCSS files and fails
 * when a value drifts from its token.
 *
 * The type is structural, so ui/ does not import any component library.
 */
export interface ThemeBridge {
  token: Record<string, string | number>;
}

export const antdTheme: ThemeBridge = {
  token: {
    colorPrimary: "#3b5bdb", // $color-brand-primary
    colorInfo: "#1c7ed6", // $color-focus
    colorSuccess: "#287f3a", // $color-success
    colorWarning: "#e67700", // $color-warning
    colorError: "#c92a2a", // $color-danger
    colorTextBase: "#121417", // $color-text-primary
    colorBgBase: "#ffffff", // $color-surface
    colorBgLayout: "#f8f9fa", // $color-background
    borderRadius: 8, // $radius-md (0.5rem, with the 16px root font size)
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', // $font-family-base
  },
};
