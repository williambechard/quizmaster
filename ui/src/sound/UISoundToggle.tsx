import type { ReactNode } from "react";
import "./UISoundToggle.scss";

/** The three sound modes: everything on, music muted, and everything muted. */
export type SoundMode = "all" | "music-off" | "muted";

/** One icon per mode: a speaker with waves (all on), one wave (music off), and a cross (muted). */
const ICONS: Record<SoundMode, ReactNode> = {
  all: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      <path d="M16 9a4 4 0 0 1 0 6" />
      <path d="M18.5 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  "music-off": (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      <path d="M16 9a4 4 0 0 1 0 6" />
    </>
  ),
  muted: (
    <>
      <path d="M3 9h4l5-4v14l-5-4H3z" />
      <path d="M16 9l5 6M21 9l-5 6" />
    </>
  ),
};

export interface UISoundToggleProps {
  mode: SoundMode;
  /** The name of the current mode, read out to screen readers and shown as a tooltip. */
  label: string;
  onClick: () => void;
}

/**
 * A small round sound button in the lower right corner. Its fill shows the mode: full when all
 * sound is on, half when music is off, and empty when everything is muted.
 */
export function UISoundToggle({ mode, label, onClick }: UISoundToggleProps) {
  return (
    <button
      type="button"
      className={`ui-sound-toggle ui-sound-toggle--${mode}`}
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" className="ui-sound-toggle__icon" aria-hidden="true">
        {ICONS[mode]}
      </svg>
    </button>
  );
}
