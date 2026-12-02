// Ordered write queue for persistence (design/03_architecture.md, "Failure behavior").
// Writes run one at a time, in the order they were queued, so a game row is always written
// before its join logs. A failed write waits and is retried. A write the database rejects for
// good (integrity, data, or syntax errors) is dropped and logged, so it cannot block the queue.
export type WriteKind = "game" | "join_log" | "results" | "audit";

export interface WriteJob {
  kind: WriteKind;
  label: string;
  run(): Promise<void>;
}

export interface WriteQueueOptions {
  maxSize: number;
  log(message: string): void;
}

export interface WriteQueue {
  enqueue(job: WriteJob): void;
  flush(): Promise<void>;
  size(): number;
}

/** Postgres error classes that will never succeed on retry: integrity, data, and syntax. */
export function isPermanentFailure(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && /^(22|23|42)/.test(code);
}

export function createWriteQueue(options: WriteQueueOptions): WriteQueue {
  const jobs: WriteJob[] = [];
  let running: Promise<void> | null = null;

  function dropOne(): void {
    // Join logs are the least valuable writes, so they go first. Anything else goes next.
    const index = jobs.findIndex((job) => job.kind === "join_log");
    const [dropped] = jobs.splice(index >= 0 ? index : 0, 1);
    if (dropped) {
      options.log(`Write queue full. Dropped ${dropped.label}.`);
    }
  }

  async function drain(): Promise<void> {
    while (jobs.length > 0) {
      const job = jobs[0];
      if (!job) {
        break;
      }
      try {
        await job.run();
        jobs.shift();
      } catch (error) {
        const reason = error instanceof Error ? error.message : "unknown error";
        if (isPermanentFailure(error)) {
          jobs.shift();
          options.log(`Dropped ${job.label} after a permanent database error: ${reason}`);
        } else {
          options.log(`Write failed, will retry ${job.label}: ${reason}`);
          break;
        }
      }
    }
  }

  /** Runs the queue. A call made while a flush is running waits for that flush to finish. */
  function flush(): Promise<void> {
    if (running === null) {
      running = drain().finally(() => {
        running = null;
      });
    }
    return running;
  }

  return {
    enqueue(job) {
      if (jobs.length >= options.maxSize) {
        dropOne();
      }
      jobs.push(job);
      void flush();
    },
    flush,
    size: () => jobs.length,
  };
}
