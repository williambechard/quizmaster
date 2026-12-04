import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useFeedback } from "../../../hooks/useFeedback";
import { UIFeedbackProvider } from "./UIFeedbackProvider";

function Trigger() {
  const { notify } = useFeedback();
  return (
    <button type="button" onClick={() => notify("success", "Saved.")}>
      Trigger
    </button>
  );
}

describe("UIFeedbackProvider", () => {
  it("shows a notice when a child reports a result", async () => {
    render(
      <UIFeedbackProvider>
        <Trigger />
      </UIFeedbackProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
  });
});
