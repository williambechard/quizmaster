/// <reference types="vite/client" />

// Every team emblem in shared/assets/emblems, as a URL the app can load. The file name (without
// .png) is the emblem key used in data/teams.config.json.
const emblemFiles = import.meta.glob("../../../shared/assets/emblems/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** The URL of the emblem with this key, or null when no file has that name. */
export function emblemUrl(key: string): string | null {
  const match = Object.entries(emblemFiles).find(([path]) => path.endsWith(`/${key}.png`));
  return match ? match[1] : null;
}
