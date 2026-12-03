import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIFilePicker } from "./UIFilePicker";

describe("UIFilePicker", () => {
  it("passes the chosen file to the caller", async () => {
    const onFile = vi.fn();
    const { container } = render(
      <UIFilePicker accept=".csv" label="Choose CSV file" onFile={onFile} />,
    );
    expect(screen.getByText(/Drop a file here/)).toBeInTheDocument();

    const input = container.querySelector('input[type="file"]');
    const file = new File(["a,b"], "questions.csv", { type: "text/csv" });
    fireEvent.change(input as HTMLInputElement, { target: { files: [file] } });

    await waitFor(() => expect(onFile).toHaveBeenCalledWith(file));
  });
});
