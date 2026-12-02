// Event names shared by the backend and every frontend (design/04_realtime_protocol.md).

/** Bump when a breaking change is made to event names or payloads. */
export const PROTOCOL_VERSION = 1;

/** Events a client sends to the server. */
export const CLIENT_EVENTS = {
  roomJoin: "room:join",
  sessionResume: "session:resume",
  heartbeat: "client:heartbeat",
  removeSeat: "room:remove-seat",
  start: "room:start",
} as const;

/** Events the server sends to clients. */
export const SERVER_EVENTS = {
  roomState: "room:state",
  error: "error",
} as const;

/** Socket.IO room channel name for one room. */
export function roomChannel(roomCode: string): string {
  return `room:${roomCode}`;
}
