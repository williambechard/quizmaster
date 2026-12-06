import { useSyncExternalStore } from "react";
import copy from "@quiz/data/copy.config.json";
import { UISoundToggle as SoundButton } from "@quiz/ui";
import { phoneAudio } from "../../../lib/audio";

/** The phone's sound button. Each tap moves to the next mode and unlocks sound. */
export function UISoundToggle() {
  const mode = useSyncExternalStore(
    (listener) => phoneAudio.subscribe(listener),
    () => phoneAudio.getMode(),
  );
  return (
    <SoundButton
      mode={mode}
      label={copy.player.sound[mode]}
      onClick={() => {
        phoneAudio.unlock();
        phoneAudio.cycleMode();
      }}
    />
  );
}
