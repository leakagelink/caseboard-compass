import { describe, expect, it } from 'vitest';
import { DIFFICULTY, hideSpot, signalFor, visibilityFor } from './ghost-search';

describe('ghost search', () => {
  it('has three modes with narrower search cones as difficulty rises', () => {
    expect(DIFFICULTY.easy.cone).toBeGreaterThan(DIFFICULTY.hard.cone);
    expect(DIFFICULTY.hard.cone).toBeGreaterThan(DIFFICULTY.veryHard.cone);
  });
  it('gives only a faint hint when aiming away and full signal when on target', () => {
    const away = signalFor({ yaw: 0, pitch: 0 }, { yaw: 120, pitch: 0 }, 40);
    expect(away).toBeGreaterThan(0);
    expect(away).toBeLessThan(0.3);
    expect(signalFor({ yaw: 120, pitch: 0 }, { yaw: 120, pitch: 0 }, 40)).toBe(1);
  });
  it('keeps a weak-signal ghost nearly invisible and a found ghost fully visible', () => {
    expect(visibilityFor(0.3, false)).toBeLessThan(0.2);
    expect(visibilityFor(0, false)).toBeGreaterThan(0);
    expect(visibilityFor(0.3, true)).toBe(1);
  });
  it('hides the ghost at least 60 degrees away from where the player looks', () => {
    const s = hideSpot(0, 10, () => 0);
    expect(Math.abs(s.yaw)).toBeGreaterThanOrEqual(60);
  });
});
