// Domain types shared by the backend and the frontends.

/** Outcome of one join attempt. Stored in join_log (design/05_data_model.md). */
export const JOIN_OUTCOMES = [
  "accepted",
  "wrong_code",
  "room_started",
  "room_full",
  "rate_limited",
  "name_rejected",
] as const;

export type JoinOutcome = (typeof JOIN_OUTCOMES)[number];
