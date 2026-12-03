import { useState } from "react";
import { CSV_MAX_BYTES, questionsFromCsv, type CsvImportResult } from "@quiz/shared";
import { UIFilePicker } from "../../components/molecules/UIFilePicker/UIFilePicker";
import { UIIssueSummary } from "../../components/molecules/UIIssueSummary/UIIssueSummary";
import { UIImportPreview } from "../../components/organisms/UIImportPreview/UIImportPreview";
import { importQuestionSet, type EditorRole } from "../../services/editorApi";
import { slugFromTitle } from "../../lib/importRules";
import "./CsvImportScreen.scss";

export interface CsvImportScreenProps {
  userId: string;
  role: EditorRole;
}

export function CsvImportScreen({ userId, role }: CsvImportScreenProps) {
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [slug, setSlug] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function handleFile(file: File) {
    setResult(null);
    setMessage(null);
    setFileError(null);
    if (file.size > CSV_MAX_BYTES) {
      setFileError("The file is larger than 1 MB.");
      return;
    }
    const parsed = questionsFromCsv(await file.text());
    setResult(parsed);
    if (parsed.title && slug === "") {
      setSlug(slugFromTitle(parsed.title));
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

  return (
    <main className="csv-import">
      <h1 className="csv-import__title">CSV import</h1>
      <p className="csv-import__help">
        One row per question. Columns: set_title, position, type, text, option_1 to option_4,
        correct_answer, numeric_tolerance, time_limit_seconds, base_points.
      </p>

      <UIFilePicker
        accept=".csv,text/csv"
        label="Choose a CSV file"
        onFile={(file) => void handleFile(file)}
      />

      {fileError ? (
        <UIIssueSummary
          title="The file was not read"
          issues={[{ path: "File", message: fileError }]}
        />
      ) : null}

      <UIImportPreview
        result={result}
        slug={slug}
        onSlugChange={setSlug}
        onImport={() => void handleImport()}
      />

      {message ? (
        <p className="csv-import__message" role="status">
          {message}
        </p>
      ) : null}
    </main>
  );
}
