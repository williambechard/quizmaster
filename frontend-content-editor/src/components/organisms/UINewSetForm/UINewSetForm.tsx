import { Input } from "antd";
import { useState, type FormEvent } from "react";
import { isValidSlug } from "../../../lib/importRules";
import { UIButton } from "../../atoms/UIButton/UIButton";
import { UIFormField } from "../../molecules/UIFormField/UIFormField";
import { UIIssueSummary } from "../../molecules/UIIssueSummary/UIIssueSummary";
import "./UINewSetForm.scss";

export interface UINewSetFormProps {
  /** Resolves to an error message, or null when the set was created. */
  onCreate: (slug: string, title: string) => Promise<string | null>;
}

const SLUG_MESSAGE = "Use only lowercase letters, numbers, and hyphens (up to 40 characters).";

/** Creates an empty question set from a short name and a title. */
export function UINewSetForm({ onCreate }: UINewSetFormProps) {
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [slugError, setSlugError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidSlug(slug)) {
      setSlugError(SLUG_MESSAGE);
      return;
    }
    setSlugError(null);
    setServerError(await onCreate(slug, title.trim() || slug));
  }

  return (
    <form className="ui-new-set-form" onSubmit={handleSubmit}>
      <h2 className="ui-new-set-form__title">New set</h2>
      <UIFormField id="new-set-slug" label="Short name" error={slugError ?? undefined}>
        {(control) => (
          <Input {...control} value={slug} onChange={(event) => setSlug(event.target.value)} />
        )}
      </UIFormField>
      <UIFormField id="new-set-title" label="Title">
        {(control) => (
          <Input {...control} value={title} onChange={(event) => setTitle(event.target.value)} />
        )}
      </UIFormField>
      <UIIssueSummary
        title="The set was not created"
        issues={serverError ? [{ path: "New set", message: serverError }] : []}
      />
      <UIButton type="submit" variant="primary">
        Create set
      </UIButton>
    </form>
  );
}
