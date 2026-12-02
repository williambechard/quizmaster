// POST /rooms: the group dashboard creates an event room (design/06_rooms_and_joining.md).
// Creation uses HTTP, not a socket event, because it happens before any socket session
// exists and needs clear status codes for the dashboard.
import { Router } from "express";
import { createRoomBodySchema } from "@quiz/shared";
import type { RoomService } from "../../../services/rooms/roomService";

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
    });

    // The response holds the host token, so it must never be cached.
    res.set("Cache-Control", "no-store");

    if (!result.ok) {
      const status =
        result.error === "room_creation_disabled"
          ? 403
          : result.error === "rate_limited"
            ? 429
            : 409;
      res.status(status).json({ error: result.error });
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
