import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIIssueSummary } from "./UIIssueSummary";

describe("UIIssueSummary", () => {
  it("renders nothing when there are no issues", () => {
    const { container } = render(<UIIssueSummary issues={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists each issue with its path", () => {
    render(
      <UIIssueSummary
        issues={[
          { path: "Question 1", message: "Text is required." },
          { path: "Set", message: "Title is required." },
        ]}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Question 1: Text is required.");
    expect(screen.getByRole("alert")).toHaveTextContent("Set: Title is required.");
  });
});
