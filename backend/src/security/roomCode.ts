// Room code generation (design/06_rooms_and_joining.md). Uses a CSPRNG, not Math.random.
import { randomInt } from "node:crypto";
import { ROOM_CODE_ALPHABET } from "@quiz/shared";

const MAX_ATTEMPTS = 100;

export function generateRoomCode(length: number, isTaken: (code: string) => boolean): string {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    let code = "";
    for (let position = 0; position < length; position += 1) {
      code += ROOM_CODE_ALPHABET.charAt(randomInt(ROOM_CODE_ALPHABET.length));
    }
    if (!isTaken(code)) {
      return code;
    }
  }
  throw new Error("Could not generate a unique room code");
}
