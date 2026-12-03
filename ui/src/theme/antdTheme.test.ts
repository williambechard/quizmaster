import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { antdTheme } from "./antdTheme";

const tokensDir = new URL("../styles/tokens/", import.meta.url);
const baseDir = new URL("../styles/base/", import.meta.url);

function readScss(url: URL): string {
  return readFileSync(url, "utf8");
}

/** Reads `$name: value;` declarations from the token files. */
function parseTokens(): Map<string, string> {
  const map = new Map<string, string>();
  for (const file of ["_colors.scss", "_radius.scss", "_typography.scss"]) {
    const source = readScss(new URL(file, tokensDir)).replace(/\/\/.*$/gm, "");
    for (const [, name, value] of source.matchAll(/\$([\w-]+):\s*([^;]+);/g)) {
      if (name && value) {
        map.set(name, value.replace(/\s+/g, " ").trim());
      }
    }
  }
  return map;
}

/** Resolves a token that refers to another token, such as $color-text-primary. */
function resolve(tokens: Map<string, string>, name: string): string {
  const value = tokens.get(name);
  if (value === undefined) {
    throw new Error(`Token $${name} not found`);
  }
  return value.startsWith("$") ? resolve(tokens, value.slice(1)) : value;
}

describe("antdTheme", () => {
  const tokens = parseTokens();

  const expected: Record<string, string | number> = {
    colorPrimary: resolve(tokens, "color-brand-primary"),
    colorInfo: resolve(tokens, "color-focus"),
    colorSuccess: resolve(tokens, "color-success"),
    colorWarning: resolve(tokens, "color-warning"),
    colorError: resolve(tokens, "color-danger"),
    colorTextBase: resolve(tokens, "color-text-primary"),
    colorBgBase: resolve(tokens, "color-surface"),
    colorBgLayout: resolve(tokens, "color-background"),
    // rem to px, using the 16px root font size the reset relies on.
    borderRadius: Number.parseFloat(resolve(tokens, "radius-md")) * 16,
    fontFamily: resolve(tokens, "font-family-base"),
  };

  it.each(Object.entries(expected))("%s matches its token", (key, value) => {
    expect(antdTheme.token[key]).toBe(value);
  });

  it("sets no keys beyond the ones checked against tokens", () => {
    expect(Object.keys(antdTheme.token).sort()).toEqual(Object.keys(expected).sort());
  });
});

describe("color custom properties", () => {
  it("declares a --color-* property for every $color-* token", () => {
    const colorNames = [...parseTokens().keys()].filter((name) => name.startsWith("color-"));
    const properties = readScss(new URL("_custom-properties.scss", baseDir));
    const missing = colorNames.filter((name) => !properties.includes(`--${name}:`));
    expect(missing).toEqual([]);
  });
});
