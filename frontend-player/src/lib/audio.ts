// Phone sound: background music for the lobby and the game, and short sound effects. The player
// picks one of three modes with the sound button: everything on, music off, or everything off. The
// choice is kept on this phone. Browsers only allow sound after a tap, so nothing plays until
// unlock() is called from a tap (joining, or the sound button).
import audioJson from "@quiz/data/player-audio.config.json";

export type SoundMode = "all" | "music-off" | "muted";

const MODES: SoundMode[] = ["all", "music-off", "muted"];
const STORAGE_KEY = "quiz-sound-mode";

interface AudioEntry {
  file: string;
  volume: number;
}

interface PlayerAudioConfig {
  music: Record<string, AudioEntry>;
  sfx: Record<string, AudioEntry>;
}

const config = audioJson as PlayerAudioConfig;

function loadMode(): SoundMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return MODES.includes(stored as SoundMode) ? (stored as SoundMode) : "all";
  } catch {
    return "all";
  }
}

class PhoneAudio {
  private mode: SoundMode = loadMode();
  private unlocked = false;
  private musicKey: string | null = null;
  private music: HTMLAudioElement | null = null;
  private listeners = new Set<() => void>();

  getMode(): SoundMode {
    return this.mode;
  }

  /** Subscribes to mode changes, for the sound button. Returns the unsubscribe function. */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Moves to the next mode: all on, music off, all off, then back to all on. */
  cycleMode(): void {
    const next = MODES[(MODES.indexOf(this.mode) + 1) % MODES.length] ?? "all";
    this.mode = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private browsing). The mode still works for this visit.
    }
    this.applyMusic();
    this.listeners.forEach((listener) => listener());
  }

  /** Call from a tap. Starts whatever music was requested before the tap. */
  unlock(): void {
    this.unlocked = true;
    this.applyMusic();
  }

  /** Plays the named track, looping, if the mode allows music. Same key again changes nothing. */
  playMusic(key: string): void {
    if (key === this.musicKey) {
      return;
    }
    this.musicKey = key;
    this.applyMusic();
  }

  stopMusic(): void {
    this.musicKey = null;
    this.applyMusic();
  }

  playSfx(key: string): void {
    const entry = config.sfx[key];
    if (!this.unlocked || this.mode === "muted" || !entry) {
      return;
    }
    const audio = new Audio(entry.file);
    audio.volume = entry.volume;
    void audio.play().catch(() => undefined);
  }

  private applyMusic(): void {
    const entry = this.musicKey ? config.music[this.musicKey] : undefined;
    const shouldPlay = this.unlocked && this.mode === "all" && entry !== undefined;
    if (!shouldPlay) {
      this.music?.pause();
      this.music = null;
      return;
    }
    if (this.music && this.music.src.endsWith(entry.file)) {
      void this.music.play().catch(() => undefined);
      return;
    }
    this.music?.pause();
    const audio = new Audio(entry.file);
    audio.loop = true;
    audio.volume = entry.volume;
    this.music = audio;
    void audio.play().catch(() => undefined);
  }
}

/** One instance for the player page. */
export const phoneAudio = new PhoneAudio();
