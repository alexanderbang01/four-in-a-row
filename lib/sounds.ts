/**
 * Sound is intentionally stubbed. The game already calls playSound() at the
 * right moments, so wiring up audio later is just registering handlers, e.g.:
 *
 *   const drop = new Audio("/sounds/drop.mp3");
 *   registerSound("drop", () => { drop.currentTime = 0; drop.play(); });
 */
export type SoundEvent = "drop" | "win" | "lose" | "draw";

const handlers: Partial<Record<SoundEvent, () => void>> = {};

export function registerSound(event: SoundEvent, play: () => void): void {
  handlers[event] = play;
}

export function playSound(event: SoundEvent): void {
  handlers[event]?.();
}
