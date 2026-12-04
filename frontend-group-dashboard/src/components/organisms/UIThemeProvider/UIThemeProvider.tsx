import { ConfigProvider, type ThemeConfig } from "antd";
import type { ReactNode } from "react";
import { antdTheme } from "@quiz/ui";
import "./UIThemeProvider.scss";

export interface UIThemeProviderProps {
  children: ReactNode;
}

/**
 * Applies the project's theme bridge to antd. Antd motion is turned off when the OS requests
 * reduced motion, through antd's `motion` seed token.
 */
export function UIThemeProvider({ children }: UIThemeProviderProps) {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The bridge holds the same values as the SCSS tokens (checked by its test). Antd types the
  // tokens more narrowly, so the cast is confined to this one place.
  const theme = {
    ...antdTheme,
    token: { ...antdTheme.token, motion: !reduceMotion },
  } as ThemeConfig;
  return <ConfigProvider theme={theme}>{children}</ConfigProvider>;
}
