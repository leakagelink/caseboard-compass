import { useEffect, useRef, useState } from 'react';
import sit from '@/assets/mascot-sit.mp4.asset.json';
import naughty from '@/assets/mascot-naughty.mp4.asset.json';
import sleep from '@/assets/mascot-sleep.mp4.asset.json';
import up from '@/assets/mascot-up.mp4.asset.json';
import left from '@/assets/mascot-left.mp4.asset.json';
import right from '@/assets/mascot-right.mp4.asset.json';
import poke from '@/assets/mascot-poke.mp4.asset.json';
import sitW from '@/assets/mascot-sit.webm.asset.json';
import naughtyW from '@/assets/mascot-naughty.webm.asset.json';
import sleepW from '@/assets/mascot-sleep.webm.asset.json';
import upW from '@/assets/mascot-up.webm.asset.json';
import leftW from '@/assets/mascot-left.webm.asset.json';
import rightW from '@/assets/mascot-right.webm.asset.json';
import pokeW from '@/assets/mascot-poke.webm.asset.json';

export type MascotClip = 'sit' | 'naughty' | 'sleep' | 'up' | 'left' | 'right' | 'poke';
const webm: Record<string, string> = { sit: sitW.url, naughty: naughtyW.url, sleep: sleepW.url, up: upW.url, left: leftW.url, right: rightW.url, poke: pokeW.url };
export const mascotClips: Record<MascotClip, string> = { sit: sit.url, naughty: naughty.url, sleep: sleep.url, up: up.url, left: left.url, right: right.url, poke: poke.url };
const IDLE_SLEEP_MS = 20000;

/** Survives page changes so a tap's flight continues on the opened screen. */
const store = { x: null as number | null, clip: null as MascotClip | null, until: 0 };

/** Pick the flight clip for a tapped target relative to the mascot. */
export function flightFor(fromX: number, toX: number, toY: number, homeY: number): MascotClip {
  if (Math.abs(toX - fromX) < 60) return toY < homeY - 120 ? 'up' : 'poke';
  return toX < fromX ? 'left' : 'right';
}

/** Presentation-only mascot: never changes game state or blocks taps. */
export function GhostMascot() {
  const [clip, setClip] = useState<MascotClip>(() => (store.clip && Date.now() < store.until ? store.clip : 'sit'));
  const [x, setX] = useState<number | null>(store.x);
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);
  const timers = useRef<number[]>([]);
  const idle = useRef<number>(0);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
    const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
    const rest = () => { store.clip = null; setClip('sit'); };
    const armIdle = () => {
      clearTimeout(idle.current);
      idle.current = window.setTimeout(() => setClip((c) => (c === 'sit' || c === 'naughty' ? 'sleep' : c)), IDLE_SLEEP_MS);
    };
    if (store.clip && Date.now() < store.until) { const left = store.until - Date.now(); if (store.clip !== 'poke') later(() => { store.clip = 'poke'; setClip('poke'); }, Math.max(0, left - 700)); later(rest, left); }
    const naughtyTimer = window.setInterval(() => setClip((c) => (c === 'sit' ? 'naughty' : c === 'naughty' ? 'sit' : c)), 11000);
    const onTap = (e: PointerEvent) => {
      armIdle();
      const target = (e.target as Element | null)?.closest('a,button,[role="switch"]');
      if (!target || target.closest('.ghost-mascot')) { setClip((c) => (c === 'sleep' ? 'sit' : c)); return; }
      const r = target.getBoundingClientRect();
      const fromX = store.x ?? window.innerWidth - 70;
      const toX = Math.min(Math.max(r.left + r.width / 2, 50), window.innerWidth - 50);
      const fly = flightFor(fromX, toX, r.top, window.innerHeight - 90);
      clear();
      store.x = toX; store.clip = fly; store.until = Date.now() + 1600;
      setX(toX); setClip(fly);
      later(() => { store.clip = 'poke'; setClip('poke'); }, 900);
      later(rest, 1600);
    };
    armIdle();
    document.addEventListener('pointerdown', onTap, true);
    return () => { clear(); clearTimeout(idle.current); clearInterval(naughtyTimer); document.removeEventListener('pointerdown', onTap, true); };
  }, []);

  if (failed) return null;
  const style = x == null ? undefined : { left: `${x}px`, right: 'auto', transform: 'translateX(-50%)' };
  return <div className="ghost-mascot pointer-events-none" style={style} aria-hidden="true" data-clip={clip}>
    <video key={clip} autoPlay={!reduced} muted playsInline loop preload="auto" onLoadedMetadata={(e) => { e.currentTarget.playbackRate = ['left', 'right', 'up'].includes(clip) ? 2 : 1; }} ><source src={webm[clip]} type="video/webm" /><source src={mascotClips[clip]} type="video/mp4" onError={() => setFailed(true)} /></video>
  </div>;
}
