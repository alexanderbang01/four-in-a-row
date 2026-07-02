/**
 * Synthesized sound effects for the events declared in sounds.ts — small
 * oscillator envelopes, no audio files to load. Call initAudio() once from a
 * client component to register a handler per event and read the persisted
 * mute preference. The AudioContext is created lazily on the first sound, so
 * it comes to life after a user gesture and satisfies autoplay policies.
 */
import { registerSound, type SoundEvent } from "./sounds";

const MUTE_KEY = "four-in-a-row:muted";

let ctx: AudioContext | null = null;
let muted = false;

function getContext(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  if (!ctx) ctx = new AudioContext();
  // The browser suspends contexts created before any user interaction.
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

interface Note {
  /** Frequency in Hz. */
  freq: number;
  /** Glide from `freq` to this over the note's duration (pitch fall/rise). */
  glideTo?: number;
  /** Start offset from now, in seconds. */
  at: number;
  duration: number;
  type?: OscillatorType;
  peak?: number;
}

function play(notes: Note[]): void {
  if (muted) return;
  const ac = getContext();
  if (!ac) return;
  for (const note of notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = note.type ?? "sine";
    const start = ac.currentTime + note.at;
    const peak = note.peak ?? 0.07;
    osc.frequency.setValueAtTime(note.freq, start);
    if (note.glideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(note.glideTo, start + note.duration);
    }
    // Fast attack, exponential decay — reads as a soft "blip", not a beep.
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0005, start + note.duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(start);
    osc.stop(start + note.duration + 0.05);
  }
}

const SOUNDS: Record<SoundEvent, Note[]> = {
  // A dull thump: quick pitch fall, triangle wave for a little body.
  drop: [{ freq: 200, glideTo: 70, at: 0, duration: 0.12, type: "triangle", peak: 0.14 }],
  // Rising major arpeggio (C5–E5–G5–C6).
  win: [
    { freq: 523.25, at: 0, duration: 0.16 },
    { freq: 659.25, at: 0.1, duration: 0.16 },
    { freq: 783.99, at: 0.2, duration: 0.16 },
    { freq: 1046.5, at: 0.3, duration: 0.32 },
  ],
  // Two falling tones.
  lose: [
    { freq: 311.13, at: 0, duration: 0.22 },
    { freq: 233.08, at: 0.18, duration: 0.36 },
  ],
  // One flat, neutral tone.
  draw: [{ freq: 392, at: 0, duration: 0.3 }],
};

export function initAudio(): void {
  if (typeof window === "undefined") return;
  try {
    muted = window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    // Storage unavailable (private mode): default to sound on.
  }
  for (const event of Object.keys(SOUNDS) as SoundEvent[]) {
    registerSound(event, () => play(SOUNDS[event]));
  }
}

export function isMuted(): boolean {
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  try {
    window.localStorage.setItem(MUTE_KEY, value ? "1" : "0");
  } catch {
    // Storage unavailable: the preference just won't persist.
  }
}
