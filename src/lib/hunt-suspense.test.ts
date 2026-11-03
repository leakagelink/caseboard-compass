import { describe, expect, it } from 'vitest';
import { HUNT_SECONDS, decoySignal, heartbeatGap, isRage, searchBucket, torchRadius, whisperPan } from './hunt-suspense';

describe('hunt suspense rules', () => {
  it('time limit: easy none, hard 120s, very hard 90s', () => {
    expect(HUNT_SECONDS).toEqual({ easy: null, hard: 120, veryHard: 90 });
  });
  it('rage below 30% ghost health', () => {
    expect(isRage(29, 100)).toBe(true);
    expect(isRage(30, 100)).toBe(false);
  });
  it('decoy can never lock (stays under 0.75)', () => {
    expect(decoySignal(1)).toBe(0.7);
  });
  it('heartbeat speeds up with signal', () => {
    expect(heartbeatGap(0)).toBe(1100);
    expect(heartbeatGap(1)).toBe(380);
  });
  it('torch shrinks as battery drains', () => {
    expect(torchRadius(100)).toBe(60);
    expect(torchRadius(0)).toBe(18);
  });
  it('whisper pans toward the ghost side', () => {
    expect(whisperPan(120)).toBe(1);
    expect(whisperPan(-30)).toBe(-0.5);
  });
  it('search time falls into one of four coarse buckets', () => {
    expect(searchBucket(0)).toBe('under-5s');
    expect(searchBucket(4_999)).toBe('under-5s');
    expect(searchBucket(5_000)).toBe('5-15s');
    expect(searchBucket(14_999)).toBe('5-15s');
    expect(searchBucket(15_000)).toBe('15-30s');
    expect(searchBucket(30_000)).toBe('over-30s');
    expect(searchBucket(-1_000)).toBe('under-5s');
  });
});
