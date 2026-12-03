import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIFeedbackProvider } from "../UIFeedbackProvider/UIFeedbackProvider";
import { UIAddEditorForm } from "./UIAddEditorForm";

function renderForm(onAdd: (email: string, role: "admin" | "editor") => Promise<string | null>) {
  return render(
    <UIFeedbackProvider>
      <UIAddEditorForm onAdd={onAdd} />
    </UIFeedbackProvider>,
  );
}

describe("UIAddEditorForm", () => {
  it("adds the trimmed email with the chosen role", async () => {
    const onAdd = vi.fn().mockResolvedValue(null);
    renderForm(onAdd);
    fireEvent.change(screen.getByLabelText("Google email"), {
      target: { value: " ana@example.com " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add editor" }));
    await waitFor(() => expect(onAdd).toHaveBeenCalledWith("ana@example.com", "editor"));
    expect(await screen.findByText(/Editor added/)).toBeInTheDocument();
  });

  it("shows the reason when the editor was not added", async () => {
    const onAdd = vi.fn().mockResolvedValue("permission denied");
    renderForm(onAdd);
    fireEvent.change(screen.getByLabelText("Google email"), {
      target: { value: "ana@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add editor" }));
    expect(await screen.findByText("Not added: permission denied")).toBeInTheDocument();
  });
});
