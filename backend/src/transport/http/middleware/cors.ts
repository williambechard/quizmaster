// Origin allowlist shared by HTTP and Socket.IO (design/17_security.md, "Transport and platform").
// Only exact origins from CORS_ORIGINS are allowed. Localhost is allowed in development only.
import type { Env } from "../../../config/env";

const LOCALHOST_ORIGIN = /^http:\/\/localhost:\d{1,5}$/;

export function isAllowedOrigin(
  origin: string | undefined,
  env: Pick<Env, "corsOrigins" | "NODE_ENV">,
): boolean {
  // Requests without an Origin header are not cross-origin browser requests.
  if (origin === undefined) {
    return true;
  }
  if (env.corsOrigins.includes(origin)) {
    return true;
  }
  return env.NODE_ENV === "development" && LOCALHOST_ORIGIN.test(origin);
}
