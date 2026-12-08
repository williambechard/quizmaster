// Payload schemas for every event and for the HTTP room creation body.
// All schemas are strict: unknown keys are rejected (design/17_security.md).
import { z } from "zod";

/** Room codes use no look-alikes: no 0, O, 1, I, or L (design/06_rooms_and_joining.md). */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

const roomCodePattern = new RegExp(`^[${ROOM_CODE_ALPHABET}]{6}$`);

export const roomCodeSchema = z.string().trim().toUpperCase().regex(roomCodePattern);

export const createRoomBodySchema = z.strictObject({
  rounds: z.number().int().min(1).max(50),
  timeLimitSeconds: z.number().int().min(5).max(120),
  setId: z
    .string()
    .regex(/^[a-z0-9-]{1,40}$/)
    .default("sample-question-set"),
});

export const answerPayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
  roundNumber: z.number().int().min(1).max(50),
  answer: z.union([z.string().min(1).max(100), z.number().finite()]),
});

export const joinPayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
  displayName: z.string().max(40),
});

export const resumePayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
  playerToken: z.string().min(32).max(128),
});

export const heartbeatPayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
});

export const startPayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
});

/** Host reset: the room goes back to the lobby with new settings (same rules as room creation). */
export const resetPayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
  ...createRoomBodySchema.shape,
});

export const removeSeatPayloadSchema = z.strictObject({
  roomCode: roomCodeSchema,
  playerId: z.uuid(),
});

/** Socket.IO handshake auth for the host (projector or host controls) connection. */
export const hostAuthSchema = z.strictObject({
  role: z.literal("host"),
  roomCode: roomCodeSchema,
  hostToken: z.string().min(32).max(128),
});

export type CreateRoomBody = z.infer<typeof createRoomBodySchema>;
export type JoinPayload = z.infer<typeof joinPayloadSchema>;
export type ResumePayload = z.infer<typeof resumePayloadSchema>;
export type RemoveSeatPayload = z.infer<typeof removeSeatPayloadSchema>;
export type HostAuth = z.infer<typeof hostAuthSchema>;

/** Error codes returned to clients. Wording is kept generic on purpose. */
export const ACK_ERRORS = [
  "invalid_payload",
  "join_refused",
  "room_full",
  "name_rejected",
  "name_not_allowed",
  "rate_limited",
  "resume_refused",
  "forbidden",
  "not_in_lobby",
  "no_players",
  "already_started",
  "seat_not_found",
  "unauthorized",
  "invalid_answer",
  "wrong_round",
  "round_closed",
  "already_answered",
  "not_in_game",
  "unknown_question_set",
  "too_many_rounds",
  "not_running",
] as const;

export type AckError = (typeof ACK_ERRORS)[number];
