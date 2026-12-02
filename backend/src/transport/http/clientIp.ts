// Client IP for rate limits and the join log. The backend runs behind one trusted proxy
// (Render), which appends the real client address to X-Forwarded-For. Only the last hop is
// trusted, so a client cannot spoof its address by sending its own header.
export function clientIpFromForwardedFor(
  forwardedFor: string | string[] | undefined,
  fallback: string,
): string {
  const header = Array.isArray(forwardedFor) ? forwardedFor.join(",") : (forwardedFor ?? "");
  const hops = header
    .split(",")
    .map((hop) => hop.trim())
    .filter((hop) => hop.length > 0);
  return hops.at(-1) ?? fallback;
}
