import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./UICircleButton.scss";

export type UICircleButtonTone = "neutral" | "danger";

export interface UICircleButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  /** Accessible name. The button shows only an icon, so the name is required. */
  label: string;
  tone?: UICircleButtonTone;
  /** The icon. Atoms do not import icon libraries, so the caller supplies it. */
  children: ReactNode;
}

/** A round icon-only button. Used for close and delete actions. */
export function UICircleButton({
  label,
  tone = "neutral",
  className,
  children,
  ...rest
}: UICircleButtonProps) {
  const classes = ["ui-circle-button", `ui-circle-button--${tone}`, className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type="button" aria-label={label} className={classes} {...rest}>
      {children}
    </button>
  );
}
