import type { ButtonHTMLAttributes, ReactNode } from "react";
import "./UIButton.scss";

export type UIButtonVariant = "primary" | "default" | "danger" | "link";

export interface UIButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  variant?: UIButtonVariant;
  type?: "button" | "submit";
  children: ReactNode;
}

/** Native button styled with tokens. Atoms do not import Ant Design (design/07). */
export function UIButton({
  variant = "default",
  type = "button",
  className,
  children,
  ...rest
}: UIButtonProps) {
  const classes = ["ui-button", `ui-button--${variant}`, className].filter(Boolean).join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
