import { useEffect, useRef, useState } from 'react';
import idleAsset from '@/assets/ghost-idle.mp4.asset.json';
import appearanceAsset from '@/assets/ghost-appearance.mp4.asset.json';
import approachAsset from '@/assets/ghost-approach.mp4.asset.json';
import ghostImg from '@/assets/ghost.png';

type Clip = 'appearance' | 'idle' | 'approach';
const clips = { appearance: appearanceAsset.url, idle: idleAsset.url, approach: approachAsset.url };

/** Clip playback is presentation only; it never sends a combat action. */
export function GhostAnimation({ name, closeness, revealed, muted }: { name: string; closeness: number; revealed: boolean; muted: boolean }) {
  const [appearing, setAppearing] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const clip: Clip = appearing ? 'appearance' : closeness >= 0.35 ? 'approach' : 'idle';

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setHidden(document.hidden);
    updateMotion(); updateVisibility();
    media.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => { media.removeEventListener('change', updateMotion); document.removeEventListener('visibilitychange', updateVisibility); };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || failed || reducedMotion) return;
    if (hidden) { video.pause(); return; }
    let cancelled = false;
    // Start silently so browsers can always show the clip; enable supplied SFX
    // only if the user's encounter gesture permits audible playback.
    video.volume = 0.3;
    video.muted = true;
    void video.play().then(() => { if (!cancelled) video.muted = muted; }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; video.pause(); };
  }, [clip, muted, hidden, failed, reducedMotion]);

  return <div className={`ghost-animation pointer-events-none ${revealed || appearing ? 'ghost-animation-visible' : 'ghost-animation-hidden'}`}>
    {failed || reducedMotion ? <img src={ghostImg} alt={name} width={768} height={1024} className="h-full w-full object-contain" /> : <video
      key={clip}
      ref={videoRef}
      src={clips[clip]}
      aria-label={`${name} · ${clip}`}
      playsInline
      muted
      preload="auto"
      loop={clip !== 'appearance'}
      onEnded={() => { if (clip === 'appearance') setAppearing(false); }}
      onError={() => setFailed(true)}
      onPause={() => { const video = videoRef.current; if (video && !document.hidden && !muted && !video.muted) { video.muted = true; void video.play().catch(() => setFailed(true)); } }}
      className="h-full w-full object-contain"
    />}
  </div>;
}