import { useEffect, useRef, useState } from 'react';
import sit from '@/assets/mascot-sit.mp4.asset.json';
import naughty from '@/assets/mascot-naughty.mp4.asset.json';
import sleep from '@/assets/mascot-sleep.mp4.asset.json';
import up from '@/assets/mascot-up.mp4.asset.json';
import left from '@/assets/mascot-left.mp4.asset.json';
import right from '@/assets/mascot-right.mp4.asset.json';
import poke from '@/assets/mascot-poke.mp4.asset.json';
import wave from '@/assets/mascot-wave.mp4.asset.json';
import celebrate from '@/assets/mascot-celebrate.mp4.asset.json';
import scared from '@/assets/mascot-scared.mp4.asset.json';
import think from '@/assets/mascot-think.mp4.asset.json';
import vanish from '@/assets/mascot-vanish.mp4.asset.json';
import appear from '@/assets/mascot-appear.mp4.asset.json';
import sitW from '@/assets/mascot-sit.webm.asset.json';
import naughtyW from '@/assets/mascot-naughty.webm.asset.json';
import sleepW from '@/assets/mascot-sleep.webm.asset.json';
import upW from '@/assets/mascot-up.webm.asset.json';
import leftW from '@/assets/mascot-left.webm.asset.json';
import rightW from '@/assets/mascot-right.webm.asset.json';
import pokeW from '@/assets/mascot-poke.webm.asset.json';
import waveW from '@/assets/mascot-wave.webm.asset.json';
import celebrateW from '@/assets/mascot-celebrate.webm.asset.json';
import scaredW from '@/assets/mascot-scared.webm.asset.json';
import thinkW from '@/assets/mascot-think.webm.asset.json';
import vanishW from '@/assets/mascot-vanish.webm.asset.json';
import appearW from '@/assets/mascot-appear.webm.asset.json';

export type MascotClip = 'sit' | 'naughty' | 'sleep' | 'up' | 'left' | 'right' | 'poke' | 'wave' | 'celebrate' | 'scared' | 'think' | 'vanish' | 'appear';
export type MascotCue = 'wave' | 'celebrate' | 'scared' | 'think' | 'vanish' | 'appear';
const webm: Record<MascotClip, string> = { sit: sitW.url, naughty: naughtyW.url, sleep: sleepW.url, up: upW.url, left: leftW.url, right: rightW.url, poke: pokeW.url, wave: waveW.url, celebrate: celebrateW.url, scared: scaredW.url, think: thinkW.url, vanish: vanishW.url, appear: appearW.url };
export const mascotClips: Record<MascotClip, string> = { sit: sit.url, naughty: naughty.url, sleep: sleep.url, up: up.url, left: left.url, right: right.url, poke: poke.url, wave: wave.url, celebrate: celebrate.url, scared: scared.url, think: think.url, vanish: vanish.url, appear: appear.url };
/** Clips that end in mist or a held pose — looping them would replay the motion. */
const NO_LOOP: MascotClip[] = ['vanish', 'appear'];
const RATE2: MascotClip[] = ['left', 'right', 'up'];
const IDLE_SLEEP_MS = 20000;

/** Survives page changes so a tap's flight or a special moment continues on the opened screen. */
const store = { x: null as number | null, clip: null as MascotClip | null, until: 0, cue: false, soft: false, flight: false, greeted: false };

/** True while a special mascot moment is still playing. */
export function mascotCueActive() { return store.cue && Date.now() < store.until; }

/** Play a special mascot moment from any screen (presentation-only). Soft cues may be interrupted by taps. */
export function mascotCue(clip: MascotCue, holdMs: number, soft = false) {
  store.clip = clip; store.cue = true; store.soft = soft; store.until = Date.now() + holdMs;
  window.dispatchEvent(new Event('mascot-cue'));
}

/** End a looping cue (e.g. thinking) — optionally only that clip — and return to sitting. */
export function mascotRest(only?: MascotClip) {
  if (only && store.clip !== only) return;
  store.clip = null; store.cue = false; store.soft = false; store.until = 0;
  window.dispatchEvent(new Event('mascot-cue'));
}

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
    const rest = () => { store.clip = null; store.cue = false; store.soft = false; store.flight = false; setClip('sit'); };
    const onCue = () => {
      // An in-progress flight keeps playing; short soft moments never override it.
      if (store.flight && Date.now() < store.until && !store.cue) return;
      clear();
      if (!store.clip || Date.now() >= store.until) { rest(); return; }
      setClip(store.clip);
      later(rest, store.until - Date.now());
    };
    const armIdle = () => {
      clearTimeout(idle.current);
      idle.current = window.setTimeout(() => setClip((c) => (c === 'sit' || c === 'naughty' ? 'sleep' : c)), IDLE_SLEEP_MS);
    };
    if (store.clip && Date.now() < store.until) {
      // Continue whatever was mid-flight or mid-cue across the page change.
      const left = store.until - Date.now();
      if (!store.cue && store.clip !== 'poke') later(() => { store.clip = 'poke'; setClip('poke'); }, Math.max(0, left - 700));
      later(rest, left);
    } else if (!store.greeted) {
      store.greeted = true;
      later(() => { if (!store.clip || Date.now() >= store.until) mascotCue('wave', 6000, true); }, 1200);
    } else {
      // Arriving on a fresh screen: the ghost reappears from mist near the bar.
      store.x = null;
      setX(null);
      later(() => { if (!store.clip || Date.now() >= store.until) mascotCue('appear', 3000, true); }, 150);
    }
    const naughtyTimer = window.setInterval(() => setClip((c) => (c === 'sit' ? 'naughty' : c === 'naughty' ? 'sit' : c)), 11000);
    const onTap = (e: PointerEvent) => {
      armIdle();
      const target = (e.target as Element | null)?.closest('a,button,[role="switch"]');
      if (!target || target.closest('.ghost-mascot')) { if (!mascotCueActive() || store.soft) setClip((c) => (c === 'sleep' ? 'sit' : c)); return; }
      if (mascotCueActive() && !store.soft) return;
      const r = target.getBoundingClientRect();
      const fromX = store.x ?? window.innerWidth - 70;
      const toX = Math.min(Math.max(r.left + r.width / 2, 50), window.innerWidth - 50);
      const fly = flightFor(fromX, toX, r.top, window.innerHeight - 90);
      clear();
      store.x = toX; store.clip = fly; store.cue = false; store.soft = false; store.flight = true; store.until = Date.now() + 1600;
      setX(toX); setClip(fly);
      later(() => { store.clip = 'poke'; setClip('poke'); }, 900);
      later(rest, 1600);
    };
    armIdle();
    window.addEventListener('mascot-cue', onCue);
    document.addEventListener('pointerdown', onTap, true);
    return () => { clear(); clearTimeout(idle.current); clearInterval(naughtyTimer); window.removeEventListener('mascot-cue', onCue); document.removeEventListener('pointerdown', onTap, true); };
  }, []);

  if (failed) return null;
  const style = x == null ? undefined : { left: `${x}px`, right: 'auto', transform: 'translateX(-50%)' };
  return <div className="ghost-mascot pointer-events-none" style={style} aria-hidden="true" data-clip={clip}>
    <video key={clip} autoPlay={!reduced} muted playsInline loop={!NO_LOOP.includes(clip)} preload="auto" onLoadedMetadata={(e) => { e.currentTarget.playbackRate = RATE2.includes(clip) ? 2 : 1; }} ><source src={webm[clip]} type="video/webm" /><source src={mascotClips[clip]} type="video/mp4" onError={() => setFailed(true)} /></video>
  </div>;
}
