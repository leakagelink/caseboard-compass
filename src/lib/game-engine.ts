import type { GameCase } from '@/data/cases';
import { completeCase, emptyCase, isUnlocked, type Save, type Verdict } from './game';

export type Encounter = { hp: number; ghostHp: number; phase: 'fight' | 'paused' | 'won' | 'lost'; lastAttack: number; scanAt: number; strikeAt: number; dodgeAt: number; revealedUntil: number; dodgeUntil: number; healed: boolean; log: string; pausedAt?: number; pauseCount?: number; powerMul?: number; energyUsed?: boolean };
export type RequestReceipt = { requestId: string; fingerprint: string; revision: number; message?: string };
export type CloudSave = Save & { encounters?: Record<string, Encounter>; locationCases?: GameCase[]; selectedArea?: string; receipts?: RequestReceipt[]; nativeRate?: { windowAt: number; count: number } };
export type GameAction = { caseId: string; kind: 'inspect' | 'judge' | 'accuse' | 'hint' | 'start' | 'tick' | 'scan' | 'strike' | 'dodge' | 'pause' | 'resume' | 'energy' | 'found'; clueId?: string | undefined; verdict?: Verdict | undefined; suspectId?: string | undefined; difficulty?: 'easy' | 'hard' | 'veryHard' | undefined };
export function applyAction(state: CloudSave, cases: GameCase[], action: GameAction, now: number): { state: CloudSave; message?: string } {
  const c = cases.find(x => x.id === action.caseId);
  if (!c || !isUnlocked(cases, state, c)) throw new Error('This case is locked or unpublished.');
  const s: CloudSave = structuredClone(state);
  const p = s.cases[c.id] ?? structuredClone(emptyCase);
  s.cases[c.id] = p;
  const clue = c.clues.find(x => x.id === action.clueId);
  if (action.kind === 'inspect') {
    if (!clue) throw new Error('Unknown clue.');
    if (!p.inspected.includes(clue.id)) p.inspected.push(clue.id);
  } else if (action.kind === 'judge') {
    if (!clue || !p.inspected.includes(clue.id) || !action.verdict) throw new Error('Inspect this clue first.');
    p.verdicts[clue.id] = action.verdict;
  } else if (action.kind === 'accuse') {
    const ready = c.clues.every(x => p.inspected.includes(x.id) && (p.verdicts[x.id] === (x.relevant ? 'relevant' : 'misleading')));
    if (!ready) return { state: s, message: 'Re-examine your evidence sorting.' };
    p.attempts = (p.attempts ?? 0) + 1;
    if (action.suspectId !== c.culprit) return { state: s, message: "That's not who the evidence points to." };
    p.accused = action.suspectId; p.deduced = true;
  } else if (action.kind === 'hint') {
    if (s.hints <= 0) throw new Error('No hints left.');
    s.hints -= 1;
    const bad = c.clues.find(x => p.verdicts[x.id] && p.verdicts[x.id] !== (x.relevant ? 'relevant' : 'misleading'));
    return { state: s, message: bad ? `Look again at "${bad.name}".` : `"${c.clues.find(x => !x.relevant)?.name}" is not what it seems.` };
  } else {
    // Location cases drop the player straight into the live hunt; the story reveals after the win.
    if (!p.deduced && !c.id.startsWith('LOC-')) throw new Error('Finish the evidence board first.');
    s.encounters ??= {};
    const current = s.encounters[c.id];
    if (current?.phase === 'paused' && current.pausedAt !== undefined && now - current.pausedAt > 900000) {
      current.phase = 'lost'; current.log = 'Pause expired. Start a new encounter.'; delete current.pausedAt;
    }
    if (action.kind === 'start') {
      // Reopening an active encounter must never restore health or cooldowns.
      if (current?.phase === 'fight' || current?.phase === 'paused') return { state: s };
      // Higher difficulty is the player's own choice: the ghost gets more health and hits harder.
      const hpMul = action.difficulty === 'hard' ? 1.15 : action.difficulty === 'veryHard' ? 1.3 : 1;
      const powerMul = action.difficulty === 'hard' ? 1.3 : action.difficulty === 'veryHard' ? 1.6 : 1;
      s.encounters[c.id] = { hp: 100, ghostHp: Math.round(c.ghost.hp * hpMul), phase: 'fight', lastAttack: now, scanAt: 0, strikeAt: 0, dodgeAt: 0, revealedUntil: 0, dodgeUntil: 0, healed: false, log: 'Sweep the area with your scanner.', ...(powerMul > 1 ? { powerMul } : {}) };
      return { state: s };
    }
    const e = s.encounters[c.id];
    if (!e) throw new Error('Start the encounter first.');
    if (e.phase === 'paused') {
      if (action.kind === 'resume' && e.pausedAt !== undefined) {
        const elapsed = Math.max(0, now - e.pausedAt);
        e.lastAttack += elapsed;
        for (const key of ['scanAt', 'strikeAt', 'dodgeAt', 'revealedUntil', 'dodgeUntil'] as const) if (e[key] > 0) e[key] += elapsed;
        delete e.pausedAt; e.phase = 'fight'; e.log = 'Encounter resumed.';
      }
      return { state: s };
    }
    if (e.phase !== 'fight') return { state: s };
    if (action.kind === 'resume') return { state: s };
    // Finding the ghost starts its attack clock: search time never lands as a burst of hits (at most one attack pending).
    if (action.kind === 'found') e.lastAttack = Math.max(e.lastAttack, now - c.ghost.attackEvery);
    const ticks = Math.floor((now - e.lastAttack) / c.ghost.attackEvery);
    const power = Math.round(c.ghost.power * (e.powerMul ?? 1));
    for (let i = 0; i < ticks && e.hp > 0; i++) {
      e.lastAttack += c.ghost.attackEvery;
      if (e.lastAttack <= e.dodgeUntil && e.lastAttack >= e.dodgeAt) e.log = 'Dodged!';
      else { e.hp = Math.max(0, e.hp - power); e.log = `${c.ghost.name} strikes! −${power}`; }
    }
    if (e.hp <= 0) { e.phase = 'lost'; return { state: s }; }
    if (action.kind === 'pause') {
      if ((e.pauseCount ?? 0) >= 5) throw new Error('Pause limit reached. Finish or restart after defeat.');
      e.pauseCount = (e.pauseCount ?? 0) + 1; e.pausedAt = now; e.phase = 'paused'; e.log = 'Encounter paused.';
      return { state: s };
    }
    // Energy pack: one per encounter, restores 20 health, never above 100.
    if (action.kind === 'energy') { if (!e.energyUsed) { e.energyUsed = true; e.hp = Math.min(100, e.hp + 20); e.log = 'Energy pack! +20 health'; } return { state: s }; }
    if (action.kind === 'scan' && now - e.scanAt >= 5000) { e.scanAt = now; e.revealedUntil = now + 3000; e.log = 'Entity revealed! Strike now.'; }
    if (action.kind === 'dodge' && now - e.dodgeAt >= 4000) { e.dodgeAt = now; e.dodgeUntil = now + 1200; e.log = 'Evading…'; }
    if (action.kind === 'strike' && now - e.strikeAt >= 700) {
      e.strikeAt = now;
      {
        // Every strike lands; a scan-revealed ghost takes a critical hit.
        const critical = now < e.revealedUntil;
        const damage = critical ? (c.ghost.mode === 'release' ? 18 : 15) : 8;
        e.ghostHp = Math.max(0, e.ghostHp - damage); e.log = critical ? `Critical hit! −${damage}` : `Hit! −${damage} · Scan karo critical ke liye`;
        if (c.id === 'CASE-003' && !e.healed && e.ghostHp > 0 && e.ghostHp < c.ghost.hp * 0.3) { e.healed = true; e.ghostHp += 40; e.log = 'Undertow! The Warden regains strength.'; }
        if (e.ghostHp === 0) { e.phase = 'won'; return { state: { ...completeCase(s, c, e.hp >= 70), encounters: s.encounters } }; }
      }
    }
  }
  return { state: s };
}