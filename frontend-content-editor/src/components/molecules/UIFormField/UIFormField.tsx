import type { ReactNode } from "react";
import "./UIFormField.scss";

/** Props the control receives so the label and error message are linked to it. */
export interface FieldControlProps {
  id: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

export interface UIFormFieldProps {
  id: string;
  label: string;
  error?: string;
  children: (control: FieldControlProps) => ReactNode;
}

/** A label, a control, and an error message, linked by id. */
export function UIFormField({ id, label, error, children }: UIFormFieldProps) {
  const errorId = `${id}-error`;
  return (
    <div className="ui-form-field">
      <label className="ui-form-field__label" htmlFor={id}>
        {label}
      </label>
      {children({
        id,
        "aria-describedby": error ? errorId : undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error ? (
        <p id={errorId} className="ui-form-field__error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
