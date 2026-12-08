import { Input, Select } from "antd";
import { useState, type FormEvent } from "react";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIFormField } from "../../molecules/UIFormField/UIFormField";
import type { EditorRoleValue } from "../UIEditorsTable/UIEditorsTable";
import { useFeedback } from "../../../hooks/useFeedback";
import "./UIAddEditorForm.scss";

export interface UIAddEditorFormProps {
  /** Resolves to an error message, or null when the editor was added. */
  onAdd: (email: string, role: EditorRoleValue) => Promise<string | null>;
}

/** Adds a Google account to the editors list. Access is granted here and nowhere else. */
export function UIAddEditorForm({ onAdd }: UIAddEditorFormProps) {
  const feedback = useFeedback();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<EditorRoleValue>("editor");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    feedback.notify("info", "Adding editor…");
    const error = await onAdd(email.trim(), role);
    if (error) {
      feedback.notify("error", `Not added: ${error}`);
    } else {
      feedback.notify("success", "Editor added. They can sign in with that Google account.");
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
    </form>
  );
}
