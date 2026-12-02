// Keyed hash of a client IP address for join_log (design/05_data_model.md, design/17_security.md).
// The raw address is never stored. The key stays on the server, so the hash cannot be
// reversed by hashing candidate addresses.
import { createHmac } from "node:crypto";

export function hashClientIp(ip: string, key: string): string {
  return createHmac("sha256", key).update(ip, "utf8").digest("hex");
}
