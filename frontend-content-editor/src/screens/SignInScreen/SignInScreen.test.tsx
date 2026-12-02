import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SignInScreen } from "./SignInScreen";

vi.mock("../../services/editorApi", () => ({
  signInWithGoogle: vi.fn().mockResolvedValue(null),
}));

describe("SignInScreen", () => {
  it("offers Google sign-in", () => {
    render(<SignInScreen notAuthorised={false} />);
    expect(screen.getByRole("button", { name: "Sign in with Google" })).toBeEnabled();
  });

  it("explains when the account is not an editor", () => {
    render(<SignInScreen notAuthorised />);
    expect(screen.getByRole("alert")).toHaveTextContent("not authorised");
  });
});
