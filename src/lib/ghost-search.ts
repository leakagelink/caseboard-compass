/** Presentation-only ghost search: the player must aim the phone (or drag) to find the ghost. Never changes combat state. */
export type Difficulty = 'easy' | 'hard' | 'veryHard';

export const DIFFICULTY: Record<Difficulty, { label: string; cone: number; holdMs: number; drift: number; escape: number; pitch: number; flicker: boolean }> = {
  easy: { label: 'Easy', cone: 70, holdMs: 600, drift: 0, escape: 0, pitch: 10, flicker: false },
  hard: { label: 'Hard', cone: 40, holdMs: 1200, drift: 6, escape: 0.25, pitch: 25, flicker: false },
  veryHard: { label: 'Very Hard', cone: 22, holdMs: 1800, drift: 14, escape: 0.5, pitch: 35, flicker: true },
};

/** Shortest signed angle from a to b in degrees (-180..180). */
export function angleDiff(a: number, b: number) {
  return ((((b - a) % 360) + 540) % 360) - 180;
}

/** Signal strength 0..1 from how close the aim is to the hidden ghost. */
export function signalFor(aim: { yaw: number; pitch: number }, ghost: { yaw: number; pitch: number }, cone: number) {
  const dy = angleDiff(aim.yaw, ghost.yaw);
  const dp = ghost.pitch - aim.pitch;
  const dist = Math.hypot(dy, dp);
  const near = Math.max(0, 1 - dist / cone);
  // Far-field hint: a faint signal is always present so the player knows which way to turn.
  const far = Math.max(0, 1 - dist / 180) * 0.3;
  return Math.max(near, far);
}

/** Ghost opacity rises with signal; weak signals stay nearly invisible. */
export function visibilityFor(signal: number, found: boolean) {
  if (found) return 1;
  return Math.min(0.85, 0.06 + Math.pow(signal, 1.8) * 0.8);
}

/** Pick a hiding spot well away from the current aim. */
export function hideSpot(aimYaw: number, pitchRange: number, rand: () => number = Math.random) {
  const away = 60 + rand() * 60;
  return { yaw: aimYaw + (rand() < 0.5 ? -away : away), pitch: (rand() * 2 - 1) * pitchRange };
}
