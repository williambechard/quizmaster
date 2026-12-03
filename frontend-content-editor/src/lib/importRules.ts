// Rules for short names and for when a CSV import may run. Pure functions, tested directly.
import type { CsvImportResult } from "@quiz/shared";

const SLUG_PATTERN = /^[a-z0-9-]{1,40}$/;

/** True when a short name matches the game's rule: lowercase letters, digits, hyphens. */
export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug);
}

/** Builds a short name from a title, or returns an empty string when nothing usable remains. */
export function slugFromTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

/** Why the import button is off, or null when the import can run. */
export function importBlockReason(result: CsvImportResult | null, slug: string): string | null {
  if (!result) return "Choose a CSV file first.";
  if (result.issues.length > 0) return "Fix the rows with errors, then choose the file again.";
  if (result.questions.length === 0) return "The file has no questions.";
  if (!isValidSlug(slug))
    return "The short name may only use lowercase letters, numbers, and hyphens.";
  return null;
}
