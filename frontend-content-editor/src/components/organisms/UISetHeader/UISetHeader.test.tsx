import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UISetHeader } from "./UISetHeader";

const base = {
  title: "Office trivia",
  onTitleChange: vi.fn(),
  onSave: vi.fn(),
  onPublish: vi.fn(),
};

describe("UISetHeader", () => {
  it("offers publish for a draft set and sends true", () => {
    const onPublish = vi.fn();
    render(<UISetHeader {...base} live={false} editable onPublish={onPublish} />);
    expect(screen.getByText("Not published")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Publish" }));
    expect(onPublish).toHaveBeenCalledWith(true);
  });

  it("offers unpublish for a live set and sends false", () => {
    const onPublish = vi.fn();
    render(<UISetHeader {...base} live editable onPublish={onPublish} />);
    expect(screen.getByText("Live")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Unpublish" }));
    expect(onPublish).toHaveBeenCalledWith(false);
  });

  it("does not show the short name", () => {
    render(<UISetHeader {...base} live={false} editable />);
    expect(screen.queryByText(/Short name/)).toBeNull();
  });

  it("hides the actions and locks the title when the editor cannot change the set", () => {
    render(<UISetHeader {...base} live={false} editable={false} />);
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    expect(screen.getByLabelText("Title")).toBeDisabled();
    expect(screen.getByText(/not change it/)).toBeInTheDocument();
  });
});
