import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UIThemeProvider } from "./UIThemeProvider";

describe("UIThemeProvider", () => {
  it("renders its children", () => {
    render(
      <UIThemeProvider>
        <p>Inside the theme</p>
      </UIThemeProvider>,
    );
    expect(screen.getByText("Inside the theme")).toBeInTheDocument();
  });
});
