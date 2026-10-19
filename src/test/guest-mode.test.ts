import { describe, expect, it } from 'vitest';
import { CASES } from '@/data/cases';
import { emptyCase, emptySave } from '@/lib/game';
import { applyAction, type CloudSave } from '@/lib/game-engine';

// Guest mode: a signed-out player gets a local-only save for Case 001 with the
// evidence board pre-cleared, so the hunt starts immediately and nothing is saved online.
const guestSave = (): CloudSave => { const s = structuredClone(emptySave) as CloudSave; s.cases['CASE-001'] = { ...structuredClone(emptyCase), deduced: true }; return s; };

describe('guest mode (Case 001 only, local)', () => {
  it('starts the Case 001 encounter without sign-in or evidence board', () => {
    const r = applyAction(guestSave(), CASES, { caseId: 'CASE-001', kind: 'start' }, 1000);
    expect(r.state.encounters?.['CASE-001']?.phase).toBe('fight');
  });
  it('lets the guest win the fight locally', () => {
    let s = guestSave();
    s = applyAction(s, CASES, { caseId: 'CASE-001', kind: 'start' }, 1000).state;
    let now = 1000;
    for (let i = 0; i < 12 && s.encounters?.['CASE-001']?.phase === 'fight'; i++) {
      s = applyAction(s, CASES, { caseId: 'CASE-001', kind: 'scan' }, now).state;
      s = applyAction(s, CASES, { caseId: 'CASE-001', kind: 'strike' }, now + 800).state;
      s = applyAction(s, CASES, { caseId: 'CASE-001', kind: 'strike' }, now + 1600).state;
      s = applyAction(s, CASES, { caseId: 'CASE-001', kind: 'strike' }, now + 2400).state;
      s = applyAction(s, CASES, { caseId: 'CASE-001', kind: 'dodge' }, now + 3100).state;
      now += 6000;
    }
    expect(s.encounters?.['CASE-001']?.phase).toBe('won');
  });
  it('still blocks guests from Case 002 (locked without solve chain)', () => {
    const s = guestSave();
    s.cases['CASE-002'] = { ...structuredClone(emptyCase), deduced: true };
    expect(() => applyAction(s, CASES, { caseId: 'CASE-002', kind: 'start' }, 1000)).toThrow();
  });
});
