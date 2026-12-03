import { fireEvent, render, screen } from "@testing-library/react";
import { questionsFromCsv } from "@quiz/shared";
import { describe, expect, it, vi } from "vitest";
import { UIImportPreview } from "./UIImportPreview";

const validCsv = [
  "set_title,position,type,text,option_1,option_2,option_3,option_4,correct_answer,numeric_tolerance,time_limit_seconds,base_points",
  "Office quiz,1,true_false,Water is wet,,,,,True,,,",
].join("\n");

describe("UIImportPreview", () => {
  it("renders nothing before a file is chosen", () => {
    const { container } = render(
      <UIImportPreview result={null} slug="" onSlugChange={vi.fn()} onImport={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("enables import for a clean file with a valid short name", () => {
    render(
      <UIImportPreview
        result={questionsFromCsv(validCsv)}
        slug="office-quiz"
        onSlugChange={vi.fn()}
        onImport={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Import" })).toBeEnabled();
  });

  it("keeps import off while the file has row errors", () => {
    const broken = validCsv.replace("True,,,", "Maybe,,,");
    render(
      <UIImportPreview
        result={questionsFromCsv(broken)}
        slug="office-quiz"
        onSlugChange={vi.fn()}
        onImport={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Import" })).toBeDisabled();
    expect(screen.getByText("Fix the rows with errors, then choose the file again.")).toBeVisible();
  });

  it("reports the short name as it changes", () => {
    const onSlugChange = vi.fn();
    render(
      <UIImportPreview
        result={questionsFromCsv(validCsv)}
        slug=""
        onSlugChange={onSlugChange}
        onImport={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Short name"), { target: { value: "quiz" } });
    expect(onSlugChange).toHaveBeenCalledWith("quiz");
  });
});
