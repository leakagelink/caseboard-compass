import { useEffect, useRef, useState } from 'react';
import idleAsset from '@/assets/ghost-idle.webm.asset.json';
import appearanceAsset from '@/assets/ghost-appearance.webm.asset.json';
import approachAsset from '@/assets/ghost-approach.webm.asset.json';
import attackAsset from '@/assets/ghost-attack.webm.asset.json';
import hitAsset from '@/assets/ghost-hit-reaction.webm.asset.json';
import disappearAsset from '@/assets/ghost-disappearance.webm.asset.json';
import defeatAsset from '@/assets/ghost-defeat.webm.asset.json';
import idleMp4 from '@/assets/ghost-idle.mp4.asset.json';
import appearanceMp4 from '@/assets/ghost-appearance.mp4.asset.json';
import approachMp4 from '@/assets/ghost-approach.mp4.asset.json';
import attackMp4 from '@/assets/ghost-attack.mp4.asset.json';
import hitMp4 from '@/assets/ghost-hit-reaction.mp4.asset.json';
import disappearMp4 from '@/assets/ghost-disappearance.mp4.asset.json';
import defeatMp4 from '@/assets/ghost-defeat.mp4.asset.json';
import ghostImg from '@/assets/ghost.png';

type Clip = 'appearance' | 'idle' | 'approach' | 'attack' | 'hit' | 'disappear' | 'defeat';
export type GhostCue = { kind: 'attack' | 'hit' | 'disappear'; sequence: number } | null;
const clips: Record<Clip, string> = { appearance: appearanceAsset.url, idle: idleAsset.url, approach: approachAsset.url, attack: attackAsset.url, hit: hitAsset.url, disappear: disappearAsset.url, defeat: defeatAsset.url };
const mp4Clips: Record<Clip, string> = { appearance: appearanceMp4.url, idle: idleMp4.url, approach: approachMp4.url, attack: attackMp4.url, hit: hitMp4.url, disappear: disappearMp4.url, defeat: defeatMp4.url };
const looping: Clip[] = ['idle', 'approach'];

/** Clip playback is presentation only; it never sends a combat action. */
export function GhostAnimation({ name, closeness, revealed, muted, cue = null, defeated = false }: { name: string; closeness: number; revealed: boolean; muted: boolean; cue?: GhostCue; defeated?: boolean }) {
  const [appearing, setAppearing] = useState(true);
  const [oneShot, setOneShot] = useState<GhostCue>(null);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hidden, setHidden] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => { if (cue && !defeated) setOneShot(cue); }, [cue?.sequence]); // eslint-disable-line react-hooks/exhaustive-deps
  const clip: Clip = defeated ? 'defeat' : oneShot ? oneShot.kind : appearing ? 'appearance' : closeness >= 0.35 ? 'approach' : 'idle';
  const clipKey = `${clip}-${oneShot?.sequence ?? 0}`;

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
    video.volume = 0.3;
    video.muted = true;
    void video.play().then(() => { if (!cancelled) video.muted = muted; }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; video.pause(); };
  }, [clipKey, muted, hidden, failed, reducedMotion]);

  const onEnded = () => {
    if (clip === 'appearance') setAppearing(false);
    else if (oneShot && !defeated) { setOneShot(null); setAppearing(false); }
  };
  const visible = revealed || appearing || Boolean(oneShot) || defeated;

  return <div className={`ghost-animation pointer-events-none ${visible ? 'ghost-animation-visible' : 'ghost-animation-hidden'}`}>
    {failed || reducedMotion ? <img src={ghostImg} alt={name} width={768} height={1024} className="h-full w-full object-contain" /> : <video
      key={clipKey}
      ref={videoRef}
      aria-label={`${name} · ${clip}`}
      playsInline
      muted
      preload="auto"
      loop={looping.includes(clip)}
      onEnded={onEnded}
      onError={() => setFailed(true)}
      className="h-full w-full object-contain"
    ><source src={clips[clip]} type="video/webm" /><source src={mp4Clips[clip]} type="video/mp4" /></video>}
  </div>;
}
