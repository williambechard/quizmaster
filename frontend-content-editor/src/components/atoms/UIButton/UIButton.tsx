import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./UIButton.scss";

export type UIButtonVariant = "primary" | "default" | "danger" | "link";
/** "touch" is the full touch target. "compact" matches the height of other controls in a row. */
export type UIButtonDensity = "touch" | "compact";

export interface UIButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  variant?: UIButtonVariant;
  density?: UIButtonDensity;
  type?: "button" | "submit";
  children: ReactNode;
}

/** Native button styled with tokens. Atoms do not import Ant Design (design/07). */
export function UIButton({
  variant = "default",
  density = "touch",
  type = "button",
  className,
  children,
  ...rest
}: UIButtonProps) {
  const classes = ["ui-button", `ui-button--${variant}`, `ui-button--${density}`, className]
    .filter(Boolean)
    .join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
