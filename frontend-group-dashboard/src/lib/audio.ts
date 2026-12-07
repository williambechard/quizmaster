// Projector sound: looping background music and one-shot sound effects, from data/audio.config.json.
// The sound button picks one of three modes: everything on, music off, or everything off. The
// choice is kept on this browser. Browsers only allow sound after a user gesture on the page, so
// nothing plays until unlock() is called (the sound button, or the "Click here for music" label).
// A file that is missing or fails to load is skipped.
import audioJson from "@quiz/data/audio.config.json";
import type { SoundMode } from "@quiz/ui";

export interface AudioEntry {
  file: string;
  volume: number;
  /** Optional wait before a sound effect starts, in ms. Used to line a sound up with the visuals. */
  delayMs?: number;
}

export interface AudioConfig {
  music: Record<string, AudioEntry>;
  sfx: Record<string, AudioEntry>;
}

const config = audioJson as AudioConfig;
const MODES: SoundMode[] = ["all", "music-off", "muted"];
const STORAGE_KEY = "quiz-projector-sound-mode";

/** Starts a file. A blocked or failed play is logged, so it shows in the browser console. */
function playAudio(audio: HTMLAudioElement, file: string): void {
  audio.play().catch((error: unknown) => {
    console.warn(`Projector sound did not play (${file}):`, error);
  });
}

function loadMode(): SoundMode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return MODES.includes(stored as SoundMode) ? (stored as SoundMode) : "all";
  } catch {
    return "all";
  }
}

class ProjectorAudio {
  private mode: SoundMode = loadMode();
  private unlocked = false;
  private musicKey: string | null = null;
  private music: HTMLAudioElement | null = null;
  private listeners = new Set<() => void>();

  isUnlocked(): boolean {
    return this.unlocked;
  }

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
      // Storage can be unavailable. The mode still works for this visit.
    }
    this.applyMusic();
    this.listeners.forEach((listener) => listener());
  }

  /** Call from a click on the page. Starts whatever music was requested before the click. */
  unlock(): void {
    this.unlocked = true;
    this.applyMusic();
  }

  /** Loops the named track, if the mode allows music. Calling it with the track already set changes nothing. */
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
    const play = () => {
      const audio = new Audio(entry.file);
      audio.volume = entry.volume;
      playAudio(audio, entry.file);
    };
    if (entry.delayMs && entry.delayMs > 0) {
      setTimeout(play, entry.delayMs);
    } else {
      play();
    }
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
      playAudio(this.music, entry.file);
      return;
    }
    this.music?.pause();
    const audio = new Audio(entry.file);
    audio.loop = true;
    audio.volume = entry.volume;
    this.music = audio;
    playAudio(audio, entry.file);
  }
}

/** One instance for the projector page. */
export const projectorAudio = new ProjectorAudio();
