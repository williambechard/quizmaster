import { useState } from "react";
import { CSV_MAX_BYTES, questionsFromCsv, type CsvImportResult } from "@quiz/shared";
import { importQuestionSet, type EditorRole } from "../../services/editorApi";
import "./CsvImportScreen.scss";

export interface CsvImportScreenProps {
  userId: string;
  role: EditorRole;
}

const SLUG_PATTERN = /^[a-z0-9-]{1,40}$/;

/** Why the import button is off, or null when the import can run. */
export function importBlockReason(result: CsvImportResult | null, slug: string): string | null {
  if (!result) return "Choose a CSV file first.";
  if (result.issues.length > 0) return "Fix the rows with errors, then choose the file again.";
  if (result.questions.length === 0) return "The file has no questions.";
  if (!SLUG_PATTERN.test(slug))
    return "The short name may only use lowercase letters, numbers, and hyphens.";
  return null;
}

export function CsvImportScreen({ userId, role }: CsvImportScreenProps) {
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    setResult(null);
    setMessage(null);
    setFileError(null);
    if (!file) return;
    if (file.size > CSV_MAX_BYTES) {
      setFileError("The file is larger than 1 MB.");
      return;
    }
    const parsed = questionsFromCsv(await file.text());
    setResult(parsed);
    if (parsed.title && slug === "") {
      setSlug(
        parsed.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 40),
      );
    }
  }

  async function handleImport() {
    if (!result) return;
    const outcome = await importQuestionSet(
      slug,
      result.title ?? slug,
      result.questions,
      userId,
      role,
    );
    setMessage(
      "error" in outcome
        ? `Not imported: ${outcome.error}`
        : "Imported. Open it from Question sets to publish.",
    );
  }

  const blocked = importBlockReason(result, slug);

  return (
    <main className="csv-import">
      <h1 className="csv-import__title">CSV import</h1>
      <p className="csv-import__help">
        One row per question. Columns: set_title, position, type, text, option_1 to option_4,
        correct_answer, numeric_tolerance, time_limit_seconds, base_points.
      </p>
      <input
        type="file"
        accept=".csv,text/csv"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />
      {fileError ? (
        <p className="csv-import__error" role="alert">
          {fileError}
        </p>
      ) : null}

      {result ? (
        <section className="csv-import__preview">
          <p>
            {result.questions.length} valid question(s), {result.issues.length} problem(s).
          </p>
          {result.issues.length > 0 ? (
            <ul className="csv-import__issues" role="alert">
              {result.issues.map((issue, index) => (
                <li key={index}>
                  Line {issue.line}: {issue.message}
                </li>
              ))}
            </ul>
          ) : null}
          <ol>
            {result.questions.map((question) => (
              <li key={question.id}>{question.text}</li>
            ))}
          </ol>
          <label>
            Short name
            <input value={slug} onChange={(event) => setSlug(event.target.value)} />
          </label>
          <button type="button" disabled={blocked !== null} onClick={() => void handleImport()}>
            Import
          </button>
          {blocked ? <p className="csv-import__help">{blocked}</p> : null}
        </section>
      ) : null}

      {message ? <p>{message}</p> : null}
    </main>
  );
}
