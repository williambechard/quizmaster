import { describe, expect, it } from "vitest";
import { createWriteQueue, isPermanentFailure, type WriteJob } from "./writeQueue";

function job(label: string, kind: WriteJob["kind"], run: () => Promise<void>): WriteJob {
  return { kind, label, run };
}

describe("writeQueue", () => {
  it("runs writes in the order they were queued", async () => {
    const order: string[] = [];
    const queue = createWriteQueue({ maxSize: 10, log: () => undefined });
    queue.enqueue(job("game", "game", async () => void order.push("game")));
    queue.enqueue(job("log", "join_log", async () => void order.push("log")));
    await queue.flush();
    expect(order).toEqual(["game", "log"]);
    expect(queue.size()).toBe(0);
  });

  it("keeps a failed write and retries it on the next flush", async () => {
    let attempts = 0;
    const logs: string[] = [];
    const queue = createWriteQueue({ maxSize: 10, log: (message) => logs.push(message) });
    queue.enqueue(
      job("results", "results", async () => {
        attempts += 1;
        if (attempts === 1) {
          throw Object.assign(new Error("network down"), { code: "PGRST000" });
        }
      }),
    );
    await queue.flush();
    expect(queue.size()).toBe(1);
    await queue.flush();
    expect(attempts).toBe(2);
    expect(queue.size()).toBe(0);
    expect(logs.some((line) => line.includes("will retry"))).toBe(true);
  });

  it("drops a write the database rejects for good, so it cannot block the queue", async () => {
    const ran: string[] = [];
    const logs: string[] = [];
    const queue = createWriteQueue({ maxSize: 10, log: (message) => logs.push(message) });
    queue.enqueue(
      job("bad row", "join_log", async () => {
        throw Object.assign(new Error("foreign key violation"), { code: "23503" });
      }),
    );
    queue.enqueue(job("next", "results", async () => void ran.push("next")));
    await queue.flush();
    expect(ran).toEqual(["next"]);
    expect(logs.some((line) => line.includes("permanent"))).toBe(true);
  });

  it("drops join logs first when full", async () => {
    const logs: string[] = [];
    const queue = createWriteQueue({ maxSize: 2, log: (message) => logs.push(message) });
    const blocked = () => new Promise<void>(() => undefined);
    queue.enqueue(job("first", "game", blocked));
    queue.enqueue(job("join", "join_log", blocked));
    queue.enqueue(job("results", "results", blocked));
    expect(queue.size()).toBe(2);
    expect(logs.some((line) => line.includes("join"))).toBe(true);
  });
});

describe("isPermanentFailure", () => {
  it("treats integrity, data, and syntax errors as permanent", () => {
    expect(isPermanentFailure({ code: "23503" })).toBe(true);
    expect(isPermanentFailure({ code: "22001" })).toBe(true);
    expect(isPermanentFailure({ code: "42P01" })).toBe(true);
    expect(isPermanentFailure({ code: "08006" })).toBe(false);
    expect(isPermanentFailure(new Error("timeout"))).toBe(false);
  });
});
