// POST /rooms: the group dashboard creates an event room (design/06_rooms_and_joining.md).
// Creation uses HTTP, not a socket event, because it happens before any socket session
// exists and needs clear status codes for the dashboard.
import { Router } from "express";
import { createRoomBodySchema } from "@quiz/shared";
import type { RoomService } from "../../../services/rooms/roomService";

function statusFor(error: string): number {
  switch (error) {
    case "room_creation_disabled":
      return 403;
    case "rate_limited":
      return 429;
    case "unknown_question_set":
    case "too_many_rounds":
      return 400;
    default:
      return 409;
  }
}

export function createRoomsRouter(roomService: RoomService): Router {
  const router = Router();

  router.post("/rooms", (req, res) => {
    const parsed = createRoomBodySchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ error: "invalid_payload" });
      return;
    }

    const result = roomService.createRoom({
      clientIp: req.ip ?? "unknown",
      rounds: parsed.data.rounds,
      timeLimitSeconds: parsed.data.timeLimitSeconds,
      setId: parsed.data.setId,
    });

    // The response holds the host token, so it must never be cached.
    res.set("Cache-Control", "no-store");

    if (!result.ok) {
      res.status(statusFor(result.error)).json({ error: result.error });
      return;
    }

    res.status(201).json({
      roomCode: result.roomCode,
      hostToken: result.hostToken,
      joinPath: `/join/${result.roomCode}`,
    });
  });

  return router;
}
