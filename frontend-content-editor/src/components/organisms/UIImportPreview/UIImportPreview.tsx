import { Button, Input } from "antd";
import type { CsvImportResult } from "@quiz/shared";
import { importBlockReason } from "../../../lib/importRules";
import { UIFormField } from "../../molecules/UIFormField/UIFormField";
import { UIIssueSummary } from "../../molecules/UIIssueSummary/UIIssueSummary";
import "./UIImportPreview.scss";

export interface UIImportPreviewProps {
  result: CsvImportResult | null;
  slug: string;
  onSlugChange: (slug: string) => void;
  onImport: () => void;
}

/** Parsed CSV rows and row errors. Import stays off until the file is clean and the name is valid. */
export function UIImportPreview({ result, slug, onSlugChange, onImport }: UIImportPreviewProps) {
  if (!result) {
    return null;
  }

  const blocked = importBlockReason(result, slug);

  return (
    <section className="ui-import-preview">
      <p className="ui-import-preview__summary">
        {result.questions.length} valid question(s), {result.issues.length} problem(s).
      </p>

      <UIIssueSummary
        title="Fix these rows, then choose the file again"
        issues={result.issues.map((issue) => ({
          path: `Line ${issue.line}`,
          message: issue.message,
        }))}
      />

      <ol className="ui-import-preview__questions">
        {result.questions.map((question) => (
          <li key={question.id}>{question.text}</li>
        ))}
      </ol>

      <UIFormField id="import-slug" label="Short name">
        {(control) => (
          <Input {...control} value={slug} onChange={(event) => onSlugChange(event.target.value)} />
        )}
      </UIFormField>

      <Button type="primary" disabled={blocked !== null} onClick={onImport}>
        Import
      </Button>
      {blocked ? <p className="ui-import-preview__help">{blocked}</p> : null}
    </section>
  );
}
