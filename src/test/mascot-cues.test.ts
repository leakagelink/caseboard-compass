import { beforeEach, describe, expect, it } from 'vitest';
import { mascotCue, mascotCueActive, mascotRest } from '@/components/GhostMascot';

describe('mascot cues', () => {
  beforeEach(() => mascotRest());

  it('cue stays active during its hold and mascotRest clears it', () => {
    mascotCue('celebrate', 8000);
    expect(mascotCueActive()).toBe(true);
    mascotRest();
    expect(mascotCueActive()).toBe(false);
  });

  it('mascotRest clears only the requested cue', () => {
    mascotCue('celebrate', 8000);
    mascotRest('think');
    expect(mascotCueActive()).toBe(true);
    mascotRest('celebrate');
    expect(mascotCueActive()).toBe(false);
  });
});
