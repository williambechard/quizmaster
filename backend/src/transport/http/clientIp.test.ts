import { describe, expect, it } from "vitest";
import { clientIpFromForwardedFor } from "./clientIp";

describe("clientIpFromForwardedFor", () => {
  it("uses the last hop the trusted proxy appended", () => {
    expect(clientIpFromForwardedFor("198.51.100.23, 203.0.113.9", "10.0.0.1")).toBe("203.0.113.9");
  });

  it("ignores a spoofed first hop", () => {
    expect(clientIpFromForwardedFor("1.2.3.4", "10.0.0.1")).toBe("1.2.3.4");
  });

  it("falls back to the socket address when no header is present", () => {
    expect(clientIpFromForwardedFor(undefined, "10.0.0.1")).toBe("10.0.0.1");
  });

  it("accepts a repeated header", () => {
    expect(clientIpFromForwardedFor(["198.51.100.1", "203.0.113.5"], "10.0.0.1")).toBe(
      "203.0.113.5",
    );
  });
});
