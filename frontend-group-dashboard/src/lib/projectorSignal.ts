// Readiness signal between the host window and the projector window (plan 010).
// The host asks ("hello"), and the projector answers ("ready") once its screen and room state are
// loaded. The host holds the start button until a projector that was opened is ready, so the
// first question appears on every screen at the same moment. Same origin only; no backend call.

const CHANNEL_NAME = "quizmaster-projector";

type SignalMessage = { type: "hello" | "ready"; roomCode: string };

function openChannel(): BroadcastChannel | null {
  return typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL_NAME);
}

// One sending channel per window. Closing it right after each post could drop the message.
let sender: BroadcastChannel | null = null;

/** Sends a message on this window's sending channel. */
function post(message: SignalMessage): void {
  if (!sender && typeof BroadcastChannel !== "undefined") {
    sender = new BroadcastChannel(CHANNEL_NAME);
  }
  sender?.postMessage(message);
}

/** Listens for messages of one type for one room. Returns a function that stops listening. */
function listen(type: SignalMessage["type"], roomCode: string, handler: () => void): () => void {
  const channel = openChannel();
  if (!channel) {
    return () => undefined;
  }
  channel.onmessage = (event: MessageEvent<SignalMessage>) => {
    if (event.data?.type === type && event.data.roomCode === roomCode) {
      handler();
    }
  };
  return () => channel.close();
}

/** Host: asks any open projector for this room to announce itself. */
export function sendHello(roomCode: string): void {
  post({ type: "hello", roomCode });
}

/** Projector: announces that it is ready to show the first question. */
export function sendReady(roomCode: string): void {
  post({ type: "ready", roomCode });
}

/** Projector: runs `handler` each time the host asks. */
export function onHello(roomCode: string, handler: () => void): () => void {
  return listen("hello", roomCode, handler);
}

/** Host: runs `handler` when a projector for this room reports ready. */
export function onReady(roomCode: string, handler: () => void): () => void {
  return listen("ready", roomCode, handler);
}
