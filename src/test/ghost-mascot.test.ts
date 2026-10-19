import { describe, expect, it } from 'vitest';
import { flightFor } from '@/components/GhostMascot';
describe('mascot flight', () => {
  it('flies left to a target on the left', () => expect(flightFor(300, 60, 700, 710)).toBe('left'));
  it('flies right to a target on the right', () => expect(flightFor(60, 300, 700, 710)).toBe('right'));
  it('flies up to a target straight above', () => expect(flightFor(200, 210, 100, 710)).toBe('up'));
  it('pokes a target right beside it', () => expect(flightFor(200, 210, 700, 710)).toBe('poke'));
});
