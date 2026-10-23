import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CASES } from '@/data/cases';
import { Route } from '@/routes/case.$caseId.hunt';

const state = vi.hoisted(() => ({ user: { id: 'player' } as { id: string } | null, save: { cases: {}, encounters: {}, xp: 0 } as any, act: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ createFileRoute: () => (options: any) => ({ options, useParams: () => ({ caseId: '001' }) }), Link: ({ children }: any) => <a>{children}</a>, notFound: () => new Error('Missing case') }));
vi.mock('@/lib/progress', async () => {
  const { CASES } = await import('@/data/cases');
  return { emptyCase: { inspected: [], deduced: false, solved: false }, emptySave: { cases: {}, xp: 0, hints: 3, flawless: [] }, isUnlocked: () => true, useCases: () => ({ cases: CASES }), useSave: () => ({ ...state, cases: CASES, loading: false, busy: false, error: null, retry: vi.fn() }) };
});
vi.mock('@/components/GameAudio', () => ({ MusicControl: () => null, useGameAudio: () => ({ playing: false, toggle: () => {}, narrating: () => {}, setIntensity: () => {}, error: '' }) }));
vi.mock('@/components/StoryPlayback', () => ({ StoryPlayback: () => null }));
vi.mock('@/components/Shell', () => ({ Bar: () => null }));

describe('Camera preview does not bypass investigation', () => {
  const getUserMedia = vi.fn();
  const stop = vi.fn();
  beforeEach(() => {
    state.user = { id: 'player' };
    state.save = { cases: {}, encounters: {}, xp: 0 };
    state.act.mockReset().mockResolvedValue({ state: state.save });
    stop.mockReset();
    getUserMedia.mockReset().mockResolvedValue({ getTracks: () => [{ stop }] });
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  const open = () => {
    const Component = Route.options.component;
    if (!Component) throw new Error('Missing encounter component');
    render(<Component />);
  };
  it('opens a preview before deduction without sending a gameplay mutation', async () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Open live camera' }));
    await screen.findByText('Live camera connected · Preview only');
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' }, audio: false });
    expect(state.act).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Close camera' }));
    expect(stop).toHaveBeenCalledTimes(1);
  });
  it('does not mutate progress when camera permission is denied', async () => {
    getUserMedia.mockRejectedValue(new DOMException('Denied', 'NotAllowedError'));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Open live camera' }));
    await screen.findByRole('alert');
    expect(state.act).not.toHaveBeenCalled();
  });
  it('starts the validated encounter only after deduction', async () => {
    const c = CASES[0];
    if (!c) throw new Error('Case 001 is missing');
    state.save.cases[c.id] = { inspected: [], deduced: true, solved: false };
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Start camera encounter' }));
    await waitFor(() => expect(state.act).toHaveBeenCalledWith({ caseId: c.id, kind: 'start', difficulty: 'easy' }));
  });
});