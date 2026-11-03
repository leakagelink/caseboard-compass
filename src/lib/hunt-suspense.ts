/** Presentation-only suspense rules for the ghost hunt. Nothing here changes server-validated combat or rewards. */
import type { Difficulty } from './ghost-search';

/** Hunt time limit in seconds; Easy has none. When it ends the ghost escapes and the player returns to the briefing. */
export const HUNT_SECONDS: Record<Difficulty, number | null> = { easy: null, hard: 120, veryHard: 90 };

/** Torch battery drain per second (percent). Mashaal refills it. */
export const BATTERY_DRAIN: Record<Difficulty, number> = { easy: 0.6, hard: 1, veryHard: 1.5 };

/** Visible torch circle radius (% of screen) from battery 0..100: dim battery shrinks the light. */
export function torchRadius(battery: number) {
  const b = Math.max(0, Math.min(100, battery)) / 100;
  return Math.round(18 + b * 42);
}

/** Heartbeat gap in ms: faster as the signal rises (1100ms far → 380ms very close). */
export function heartbeatGap(signal: number) {
  const s = Math.max(0, Math.min(1, signal));
  return Math.round(1100 - s * 720);
}

/** Rage phase starts when the ghost is below 30% health. */
export function isRage(ghostHp: number, maxHp: number) {
  return maxHp > 0 && ghostHp / maxHp < 0.3;
}

/** Decoy signal (Very Hard only) never reaches the 0.75 lock threshold, so it can mislead but never lock. */
export function decoySignal(raw: number) {
  return Math.min(0.7, Math.max(0, raw) * 0.7);
}

/** Stereo pan -1..1 for whispers, from where the ghost hides relative to the aim. */
export function whisperPan(dy: number) {
  return Math.max(-1, Math.min(1, dy / 60));
}

/** Search-time bucket for the ghost-found count. Coarse buckets keep the recorded value low-cardinality. */
export function searchBucket(ms: number) {
  const s = Math.max(0, ms) / 1000;
  if (s < 5) return 'under-5s';
  if (s < 15) return '5-15s';
  if (s < 30) return '15-30s';
  return 'over-30s';
}
