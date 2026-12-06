import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UIProjectorBackground } from "./UIProjectorBackground";

const particles = vi.hoisted(() => vi.fn(() => null));

vi.mock("@tsparticles/react", () => ({
  default: particles,
  ParticlesProvider: ({ children }: { children: unknown }) => children,
}));
vi.mock("@tsparticles/slim", () => ({ loadSlim: vi.fn() }));

describe("UIProjectorBackground", () => {
  it("runs an animated preset when motion is allowed", () => {
    window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
    particles.mockClear();
    render(<UIProjectorBackground step={1} />);
    expect(particles).toHaveBeenCalled();
  });

  it("stays still with reduced motion", () => {
    window.matchMedia = (() => ({ matches: true })) as unknown as typeof window.matchMedia;
    particles.mockClear();
    render(<UIProjectorBackground step={1} />);
    expect(particles).not.toHaveBeenCalled();
  });
});
