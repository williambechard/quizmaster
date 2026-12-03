import { Input, Select } from "antd";
import { useState, type FormEvent } from "react";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIFormField } from "../../molecules/UIFormField/UIFormField";
import type { EditorRoleValue } from "../UIEditorsTable/UIEditorsTable";
import "./UIAddEditorForm.scss";

export interface UIAddEditorFormProps {
  /** Resolves to an error message, or null when the editor was added. */
  onAdd: (email: string, role: EditorRoleValue) => Promise<string | null>;
}

/** Adds a Google account to the editors list. Access is granted here and nowhere else. */
export function UIAddEditorForm({ onAdd }: UIAddEditorFormProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<EditorRoleValue>("editor");
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const error = await onAdd(email.trim(), role);
    setMessage(error ? `Not added: ${error}` : "Added. They can sign in with that Google account.");
    if (!error) {
      setEmail("");
    }
  }

  return (
    <form className="ui-add-editor-form" onSubmit={handleSubmit}>
      <UIFormField id="add-editor-email" label="Google email">
        {(control) => (
          <Input
            {...control}
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        )}
      </UIFormField>
      <UIFormField id="add-editor-role" label="Role">
        {(control) => (
          <Select
            {...control}
            value={role}
            options={[
              { value: "editor", label: "Editor" },
              { value: "admin", label: "Admin" },
            ]}
            onChange={(value: EditorRoleValue) => setRole(value)}
          />
        )}
      </UIFormField>
      <UIButton type="submit" variant="primary">
        Add editor
      </UIButton>
      {message ? (
        <p role="status" className="ui-add-editor-form__message">
          {message}
        </p>
      ) : null}
    </form>
  );
}
