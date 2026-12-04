import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";

// Vitest globals are off, so Testing Library does not unmount rendered trees by itself.
afterEach(() => {
  cleanup();
});

// jsdom lacks these browser APIs. Ant Design reads them when it mounts responsive components.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }),
});

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;

// jsdom has no PointerEvent. Mouse events carry the same clientX, so tests can drive drags with
// pointer events that have coordinates.
if (!("PointerEvent" in window)) {
  Object.defineProperty(window, "PointerEvent", { writable: true, value: MouseEvent });
}
