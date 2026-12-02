// CSV import for question sets (design/12_content_pipeline.md). Pure functions, no I/O.
// Each row becomes one question. Every row is checked with the same schema as the game
// (questionSetSchema), so a set that imports cleanly also loads in the game.
import { questionSetSchema, type QuestionSet } from "../config/schemas";

export const CSV_HEADERS = [
  "set_title",
  "position",
  "type",
  "text",
  "option_1",
  "option_2",
  "option_3",
  "option_4",
  "correct_answer",
  "numeric_tolerance",
  "time_limit_seconds",
  "base_points",
] as const;

/** Limits from design/17_security.md. Checked before parsing. */
export const CSV_MAX_BYTES = 1024 * 1024;
export const CSV_MAX_ROWS = 500;

export type QuestionDraft = QuestionSet["questions"][number];

export interface CsvIssue {
  line: number;
  message: string;
}

export interface CsvImportResult {
  title: string | null;
  questions: QuestionDraft[];
  issues: CsvIssue[];
}

/** Splits CSV text into rows of cells. Handles quoted cells, doubled quotes, and CRLF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text.charAt(index);
    if (quoted) {
      if (char === '"' && text.charAt(index + 1) === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text.charAt(index + 1) === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((candidate) => candidate.some((value) => value.trim() !== ""));
}

/** Cells that spreadsheet programs would evaluate are kept as plain text. */
export function neutralizeCell(value: string): string {
  return /^[=+\-@]/.test(value) ? `'${value}` : value;
}

function cellOf(row: string[], index: Map<string, number>, name: string): string {
  const position = index.get(name);
  return position === undefined ? "" : (row[position] ?? "").trim();
}

/** Parses a question set CSV. Returns the questions that passed and an issue for each row that did not. */
export function questionsFromCsv(text: string): CsvImportResult {
  const issues: CsvIssue[] = [];
  const rows = parseCsv(text);
  const header = rows[0];
  if (!header) {
    return { title: null, questions: [], issues: [{ line: 1, message: "The file is empty." }] };
  }

  const columns = new Map(header.map((name, position) => [name.trim(), position]));
  const missing = CSV_HEADERS.filter((name) => !columns.has(name));
  if (missing.length > 0) {
    return {
      title: null,
      questions: [],
      issues: [{ line: 1, message: `Missing columns: ${missing.join(", ")}` }],
    };
  }

  const dataRows = rows.slice(1);
  if (dataRows.length > CSV_MAX_ROWS) {
    return {
      title: null,
      questions: [],
      issues: [{ line: 1, message: `The file has more than ${CSV_MAX_ROWS} rows.` }],
    };
  }

  const titles = new Set<string>();
  const questions: QuestionDraft[] = [];
  const seenPositions = new Set<number>();

  dataRows.forEach((row, offset) => {
    const line = offset + 2;
    const get = (name: string) => cellOf(row, columns, name);
    const title = get("set_title");
    if (title) {
      titles.add(title);
    }

    const position = Number(get("position"));
    if (!Number.isInteger(position) || position < 1) {
      issues.push({ line, message: "position must be a whole number, 1 or more." });
      return;
    }
    if (seenPositions.has(position)) {
      issues.push({ line, message: `position ${position} is used more than once.` });
      return;
    }
    seenPositions.add(position);

    const type = get("type");
    const options = [get("option_1"), get("option_2"), get("option_3"), get("option_4")].filter(
      (option) => option !== "",
    );
    const optional = (name: string) => (get(name) === "" ? undefined : Number(get(name)));
    const correct = get("correct_answer");
    const id = `q${String(position).padStart(2, "0")}`;
    const base = {
      id,
      text: get("text"),
      ...(optional("time_limit_seconds") !== undefined
        ? { timeLimitSeconds: optional("time_limit_seconds") }
        : {}),
      ...(optional("base_points") !== undefined ? { basePoints: optional("base_points") } : {}),
    };

    let candidate: unknown;
    if (type === "true_false") {
      candidate = { ...base, type: "true_false", correctAnswer: correct };
    } else if (type === "multiple_choice") {
      candidate = { ...base, type: "multiple_choice", options, correctAnswer: correct };
    } else if (type === "numeric") {
      const tolerance = optional("numeric_tolerance") ?? 0;
      candidate = { ...base, type: "numeric", correctAnswer: Number(correct), tolerance };
    } else {
      issues.push({
        line,
        message: `type must be true_false, multiple_choice, or numeric (got "${type}").`,
      });
      return;
    }

    const checked = questionSetSchema.safeParse({ title: "row", questions: [candidate] });
    if (!checked.success) {
      for (const issue of checked.error.issues) {
        issues.push({ line, message: issue.message });
      }
      return;
    }
    questions.push(checked.data.questions[0] as QuestionDraft);
  });

  if (titles.size > 1) {
    issues.push({ line: 2, message: "All rows must have the same set_title." });
  }

  questions.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  return { title: titles.values().next().value ?? null, questions, issues };
}
