import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UICountUp } from "./UICountUp";

describe("UICountUp", () => {
  it("shows the final number at once when reduced motion is on", () => {
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    render(<UICountUp value={150} />);
    expect(screen.getByText("150")).toBeInTheDocument();
  });
});
