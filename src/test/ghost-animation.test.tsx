import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GhostAnimation } from '@/components/GhostAnimation';

describe('Uploaded ghost playback', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); });
  it('plays appearance once, then idle, then approach without a gameplay callback', () => {
    const { container, rerender } = render(<GhostAnimation name="Ghost" closeness={0} revealed muted />);
    const appearance = container.querySelector('video');
    if (!appearance) throw new Error('Missing appearance video');
    expect(appearance.querySelector('source')?.src).toContain('ghost-appearance.webm');
    expect(appearance.loop).toBe(false);
    fireEvent.ended(appearance);
    expect(container.querySelector('video source')?.getAttribute('src')).toContain('ghost-idle.webm');
    expect(container.querySelector('video')?.loop).toBe(true);
    rerender(<GhostAnimation name="Ghost" closeness={0.5} revealed muted />);
    expect(container.querySelector('video source')?.getAttribute('src')).toContain('ghost-approach.webm');
  });
  it('applies the encounter sound setting to supplied audio', async () => {
    const { container, rerender } = render(<GhostAnimation name="Ghost" closeness={0} revealed muted={false} />);
    await waitFor(() => expect(container.querySelector('video')?.muted).toBe(false));
    expect(container.querySelector('video')?.volume).toBe(0.3);
    rerender(<GhostAnimation name="Ghost" closeness={0} revealed muted />);
    await waitFor(() => expect(container.querySelector('video')?.muted).toBe(true));
  });
  it('falls back to a still image when video fails', () => {
    const { container } = render(<GhostAnimation name="Ghost" closeness={0} revealed muted />);
    const video = container.querySelector('video');
    if (!video) throw new Error('Missing video');
    fireEvent.error(video);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('img')?.alt).toBe('Ghost');
  });
});