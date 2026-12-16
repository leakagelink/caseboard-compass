import { createFileRoute, ClientOnly, Link, notFound } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { CASES, type GameCase } from "@/data/cases";
import { StoryPlayback } from '@/components/StoryPlayback';
import { emptyCase, emptySave, isUnlocked, useCases, useSave } from "@/lib/progress";
import { applyAction, type CloudSave, type GameAction } from "@/lib/game-engine";
import { Bar } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Volume2, VolumeX, Radar, Shield, Zap, Pause, Play, Camera, CameraOff, FolderSearch, Eye, Flashlight, Settings2 } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { mascotCue } from '@/components/GhostMascot';
import { useGameAudio } from '@/components/GameAudio';
import cityScene from '@/assets/case-city.jpg';
import { BATTERY_DRAIN, HUNT_SECONDS, decoySignal, heartbeatGap, isRage, searchBucket, torchRadius, whisperPan } from '@/lib/hunt-suspense';
import ghostImg from '@/assets/ghost.png';
import { DIFFICULTY, angleDiff, hideSpot, signalFor, visibilityFor, type Difficulty } from '@/lib/ghost-search';

// 3D ghost model loads only in the browser, after hydration.
const PowerUp3D = lazy(() => import('@/components/PowerUp3D').then(m => ({ default: m.PowerUp3D })));
const Ghost3D = lazy(() => import('@/components/Ghost3D').then(m => ({ default: m.Ghost3D })));

export const Route = createFileRoute("/case/$caseId/hunt")({
  loader: ({ params }) => {
    const c = CASES.find((x) => x.slug === params.caseId);
    if (!c && /^loc-[a-z0-9]+-[1-3]$/.test(params.caseId)) return { title: 'Location case', id: params.caseId, ghost: 'Location ghost' };
    if (!c) throw notFound();
    return { title: c.title, ghost: c.ghost.name };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `Ghost Encounter — ${loaderData?.ghost ?? "Entity"} | Bhoot Chor: Ghost Hunt AR` },
      { name: "description", content: "Scan, dodge and confront the ghost with the spectral scanner." },
      { property: "og:title", content: `Ghost Encounter — ${loaderData?.title ?? "Case"}` },
      { property: "og:description", content: "Confront the ghost through your camera or in practice mode." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Hunt,
});

function Hunt() {
  const { caseId } = Route.useParams();
  const { cases, loading } = useSave();
  const c = cases.find(x => x.slug === caseId);
  if (loading) return <p role="status">Loading encounter…</p>;
  if (!c) throw notFound();
  return <HuntReady key={c.id} c={c} />;
}

function HuntReady({ c }: { c: GameCase }) {
  const { caseId } = Route.useParams();
  const { cases } = useCases();
  const { save: cloudSave, act: cloudAct, user, guest, loading, busy: cloudBusy, error, retry } = useSave();
  // Guest mode: signed-out players may try Case 001 only, fully on-device — nothing is saved online.
  const isGuest = guest && !user && c.id === 'CASE-001';
  const [guestSave, setGuestSave] = useState<CloudSave>(() => { const s = structuredClone(emptySave); s.cases['CASE-001'] = { ...structuredClone(emptyCase), deduced: true }; return s; });
  const guestRef = useRef(guestSave); guestRef.current = guestSave;
  const [guestBusy, setGuestBusy] = useState(false);
  const [guestError, setGuestError] = useState<string | null>(null);
  const guestAct = async (action: GameAction) => {
    setGuestBusy(true);
    try {
      const result = applyAction(guestRef.current, CASES, action, Date.now());
      guestRef.current = result.state;
      setGuestSave(result.state);
      setGuestError(null);
      return result;
    } catch (err) { setGuestError(err instanceof Error ? err.message : 'Action failed.'); return null; }
    finally { setGuestBusy(false); }
  };
  const save = isGuest ? guestSave : cloudSave;
  const act = isGuest ? guestAct : cloudAct;
  const busy = isGuest ? guestBusy : cloudBusy;
  const p = save.cases[c.id] ?? emptyCase;
  const e = save.encounters?.[c.id];
  const [started, setStarted] = useState(false);
  const [camera, setCamera] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [now, setNow] = useState(0);
  const [vision, setVision] = useState<'cold' | 'night' | 'spirit'>('cold');
  const [torch, setTorch] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [prefs, setPrefs] = useState({ fx: true, whispers: true, shake: true });
  const [shaking, setShaking] = useState(false);
  const [tapMark, setTapMark] = useState<{ x: number; y: number; sequence: number } | null>(null);
  useEffect(() => { try { const s = localStorage.getItem('casezero-camera-prefs'); if (s) setPrefs(p => ({ ...p, ...JSON.parse(s) })); } catch { /* defaults */ } }, []);
  const setPref = (k: 'fx' | 'whispers' | 'shake', v: boolean) => setPrefs(p => { const n = { ...p, [k]: v }; try { localStorage.setItem('casezero-camera-prefs', JSON.stringify(n)); } catch { /* optional */ } return n; });
  useEffect(() => { if (!camera) { setTorch(false); return; } const id = setInterval(() => setNow(Date.now()), 400); return () => clearInterval(id); }, [camera]);
  const [effect, setEffect] = useState<{ kind: string; sequence: number } | null>(null);
  const previousHp = useRef(e?.hp ?? 100);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const activeRef = useRef(true);
  const requestRef = useRef(0);
  const busyRef = useRef(false);
  busyRef.current = busy;
  const actRef = useRef(act); actRef.current = act;
  const phase = p.solved && !started ? 'won' : e?.phase === 'paused' ? 'paused' : started ? e?.phase ?? 'intro' : 'intro';
  const stopCamera = () => { requestRef.current += 1; streamRef.current?.getTracks().forEach(t => t.stop()); streamRef.current = null; setCamera(false); };
  useEffect(() => { activeRef.current = true; return () => { activeRef.current = false; requestRef.current += 1; streamRef.current?.getTracks().forEach(t => t.stop()); void audioRef.current?.close(); }; }, []);
  useEffect(() => {
    if (!camera || !videoRef.current || !streamRef.current) return;
    videoRef.current.srcObject = streamRef.current;
    void videoRef.current.play().catch(() => { setCamError('Camera playback failed. Practice mode is still available.'); stopCamera(); });
  }, [camera]);
  useEffect(() => {
    if (phase !== 'fight') return;
    const clock = setInterval(() => setNow(Date.now()), 100);
    const tick = setInterval(() => { if (!busyRef.current && foundRef.current) void actRef.current({ caseId: c.id, kind: 'tick' }); }, 1200);
    return () => { clearInterval(clock); clearInterval(tick); };
  }, [phase, c.id]);
  useEffect(() => { if (phase === 'won' || phase === 'lost') stopCamera(); }, [phase]);
  // Mascot celebrates a win and panics on a loss — presentation only.
  useEffect(() => { if (phase === 'won') mascotCue('celebrate', 8000); else if (phase === 'lost') mascotCue('scared', 8000); }, [phase]);
  useEffect(() => {
    if (phase === 'fight' && e && e.hp < previousHp.current) setEffect(prev => ({ kind: 'damage', sequence: (prev?.sequence ?? 0) + 1 }));
    previousHp.current = e?.hp ?? 100;
  }, [e?.hp, phase]);
  useEffect(() => { if (!prefs.shake || effect?.kind !== 'damage') return; setShaking(true); const t = setTimeout(() => setShaking(false), 420); return () => clearTimeout(t); }, [effect, prefs.shake]);
  const { setIntensity, playing, toggle } = useGameAudio();
  const foundCounted = useRef(false);
  const huntStart = useRef(0);
  const musicWasOn = useRef(false);
  // One sound control for the whole encounter: hunt effects and background music together.
  const toggleSound = () => { const next = !muted; setMuted(next); if (next) { musicWasOn.current = playing; if (playing) toggle(); } else if (musicWasOn.current && !playing) { toggle(); musicWasOn.current = false; } };
  const sound = (frequency: number) => {
    if (muted) return;
    try { audioRef.current ??= new AudioContext(); const ctx = audioRef.current; void ctx.resume(); const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.frequency.value = frequency; gain.gain.setValueAtTime(0.045, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18); osc.connect(gain); gain.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + 0.18); } catch { /* Sound is optional; gameplay remains available. */ }
  };
  const begin = async () => { sound(180); const result = await act({ caseId: c.id, kind: 'start', difficulty }); if (result && activeRef.current) { orientBase.current = null; aimRef.current = { yaw: 0, pitch: 0 }; rehide(); setUsedPower({ torch: false, charm: false, energy: false }); setBoostUntil(0); setCharmUntil(0); setBattery(100); setEscaped(false); { const t = HUNT_SECONDS[difficulty]; setDeadline(t ? Date.now() + t * 1000 : 0); } decoyRef.current = hideSpot(0, cfg.pitch); try { const D = DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }; void D.requestPermission?.(); } catch { /* drag still works */ } huntStart.current = Date.now(); foundCounted.current = false; setNow(Date.now()); setStarted(true); } if (result && activeRef.current) window.__lovableEvents?.track?.("project.hunt_started", { case_id: c.id, difficulty, guest: isGuest }); return Boolean(result); };
  const pause = async () => { if (await act({ caseId: c.id, kind: 'pause' })) stopCamera(); };
  const resume = async () => { if (await act({ caseId: c.id, kind: 'resume' })) { setNow(Date.now()); setStarted(true); } };
  const startAR = async () => {
    setRequesting(true); setCamError(null); const request = ++requestRef.current;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (!activeRef.current || request !== requestRef.current) { stream.getTracks().forEach(t => t.stop()); return; }
      streamRef.current = stream;
       if (!allowed || await begin()) setCamera(true); else stopCamera();
    } catch (err) {
      if (activeRef.current) setCamError(err instanceof DOMException && err.name === 'NotAllowedError' ? 'Camera permission was denied. Use practice mode or allow the camera and retry.' : 'Camera is unavailable. You can still play in practice mode.');
    } finally { if (activeRef.current) setRequesting(false); }
  };
  const command = async (kind: 'scan' | 'strike' | 'dodge') => { sound(kind === 'scan' ? 650 : kind === 'strike' ? 110 : 320); setEffect(prev => ({ kind, sequence: (prev?.sequence ?? 0) + 1 })); const result = await act({ caseId: c.id, kind }); if (kind === 'strike' && result && !p.solved && result.state.cases[c.id]?.solved) window.__lovableEvents?.track?.("project.ghost_defeated", { case_id: c.id, difficulty, guest: isGuest }); if (kind === 'strike' && found && Date.now() >= charmUntil && Math.random() < cfg.escape * 0.35 * (e && isRage(e.ghostHp, c.ghost.hp) ? 2 : 1)) rehide(); };
  const isLocationCase = c.id.startsWith('LOC-');
  const allowed = Boolean(isGuest || (user && (p.deduced || isLocationCase) && isUnlocked(cases, save, c)));
  const revealed = Boolean(e && now < e.revealedUntil);
  // ---- Ghost search (presentation only): aim the phone or drag to find the hidden ghost before you can strike. ----
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  useEffect(() => { try { const d = localStorage.getItem('casezero-difficulty'); if (d && d in DIFFICULTY) setDifficulty(d as Difficulty); } catch { /* default */ } }, []);
  const chooseDifficulty = (d: Difficulty) => { setDifficulty(d); try { localStorage.setItem('casezero-difficulty', d); } catch { /* optional */ } };
  const cfg = DIFFICULTY[difficulty];
  const aimRef = useRef({ yaw: 0, pitch: 0 });
  const spotRef = useRef(hideSpot(0, cfg.pitch));
  const holdRef = useRef<number | null>(null);
  const orientBase = useRef<number | null>(null);
  const [found, setFound] = useState(false);
  const foundRef = useRef(false);
  useEffect(() => { foundRef.current = found; }, [found]);
  const dragRef = useRef({ yaw: 0, pitch: 0 });
  const [signal, setSignal] = useState(0);
  const [holding, setHolding] = useState(false);
  const [aimView, setAimView] = useState({ dy: 120, dp: 0 });
  const [boostUntil, setBoostUntil] = useState(0);
  const [charmUntil, setCharmUntil] = useState(0);
  const [usedPower, setUsedPower] = useState<{ torch: boolean; charm: boolean; energy: boolean }>({ torch: false, charm: false, energy: false });
  const boostRef = useRef(0); boostRef.current = boostUntil;
  const charmRef = useRef(0); charmRef.current = charmUntil;
  const pickPower = (k: 'torch' | 'charm') => { sound(880); setUsedPower(u => ({ ...u, [k]: true })); if (k === 'torch') { setBoostUntil(Date.now() + 15000); setBattery(100); } else setCharmUntil(Date.now() + 20000); mascotCue('celebrate', 1500); };
  const rehide = () => { spotRef.current = hideSpot(aimRef.current.yaw, cfg.pitch); holdRef.current = null; setFound(false); setHolding(false); setSignal(0); };
  useEffect(() => {
    if (phase !== 'fight') return;
    const onOrient = (ev: DeviceOrientationEvent) => {
      if (ev.alpha == null || ev.beta == null) return;
      orientBase.current ??= ev.alpha;
      aimRef.current = { yaw: angleDiff(ev.alpha, orientBase.current) + dragRef.current.yaw, pitch: Math.max(-60, Math.min(60, ev.beta - 90 + dragRef.current.pitch)) };
    };
    window.addEventListener('deviceorientation', onOrient);
    const id = setInterval(() => {
      const spot = spotRef.current;
      if (cfg.drift && !found) spot.yaw += Math.sin(Date.now() / 2300) * cfg.drift * 0.1;
      const sig = signalFor(aimRef.current, spot, cfg.cone * (revealedRef.current ? 1.5 : 1) * (Date.now() < boostRef.current ? 1.8 : 1));
      const decoy = difficulty === 'veryHard' && !found ? decoySignal(signalFor(aimRef.current, decoyRef.current, cfg.cone)) : 0;
      setSignal(Math.max(sig, decoy));
      setAimView({ dy: angleDiff(aimRef.current.yaw, spot.yaw), dp: spot.pitch - aimRef.current.pitch });
      if (found) return;
      if (sig > 0.75) { holdRef.current ??= Date.now(); setHolding(true); if (Date.now() - holdRef.current >= (Date.now() < charmRef.current ? 0 : cfg.holdMs)) { setFound(true); setHolding(false); void actRef.current({ caseId: c.id, kind: 'found' }); mascotCue('scared', 1500); if (!foundCounted.current) { foundCounted.current = true; window.__lovableEvents?.track?.("project.ghost_found", { case_id: c.id, difficulty, guest: isGuest, search_time: searchBucket(Date.now() - huntStart.current) }); } } }
      else { holdRef.current = null; setHolding(false); }
    }, 100);
    return () => { window.removeEventListener('deviceorientation', onOrient); clearInterval(id); };
  }, [phase, found, cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  const revealedRef = useRef(false); revealedRef.current = revealed;
  const dragAim = (ev: { buttons: number; movementX: number; movementY: number }) => { if (phase !== 'fight' || found || !ev.buttons) return; dragRef.current = { yaw: dragRef.current.yaw - ev.movementX * 0.3, pitch: dragRef.current.pitch + ev.movementY * 0.3 }; aimRef.current = { yaw: aimRef.current.yaw - ev.movementX * 0.3, pitch: Math.max(-60, Math.min(60, aimRef.current.pitch + ev.movementY * 0.3)) }; };
  const flicker = cfg.flicker && !found ? 0.55 + 0.45 * Math.abs(Math.sin(now / 170)) : 1;
  const ghostVisibility = visibilityFor(signal, found) * flicker;
  const ghostShift = found ? { x: 0, y: 0 } : { x: Math.max(-1.6, Math.min(1.6, aimView.dy / 30)), y: Math.max(-1.2, Math.min(1.2, -aimView.dp / 30)) };
  useEffect(() => {
    if (phase === 'fight' && e) {
      const closeness = 1 - e.ghostHp / c.ghost.hp;
      setIntensity(Math.min(1, closeness * 0.85 + (revealed ? 0.25 : 0)));
    } else {
      setIntensity(0);
    }
  }, [phase, e?.ghostHp, revealed, c.ghost.hp, setIntensity]);
  useEffect(() => () => setIntensity(0), [setIntensity]);
  // ---- Suspense layer (presentation only): heartbeat, jump scares, torch battery, panned whispers, time limit, decoys, rage, story fragments. ----
  const [battery, setBattery] = useState(100);
  const [deadline, setDeadline] = useState(0);
  const [escaped, setEscaped] = useState(false);
  const [scare, setScare] = useState<{ side: 'left' | 'right'; seq: number } | null>(null);
  const [whisperSide, setWhisperSide] = useState<{ text: string; side: number; seq: number } | null>(null);
  const decoyRef = useRef(hideSpot(0, 20));
  const signalRef = useRef(0); signalRef.current = signal;
  const aimViewRef = useRef(aimView); aimViewRef.current = aimView;
  const searching = phase === 'fight' && !found;
  const buzz = (pattern: number | number[]) => { if (prefs.shake) try { navigator.vibrate?.(pattern); } catch { /* optional */ } };
  const tone = (freq: number, dur: number, vol: number, pan = 0, type: OscillatorType = 'sine', endFreq?: number) => {
    if (muted) return;
    try { audioRef.current ??= new AudioContext(); const ctx = audioRef.current; void ctx.resume(); const t = ctx.currentTime; const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(freq, t); if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur); const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); const panner = ctx.createStereoPanner(); panner.pan.value = pan; osc.connect(g); g.connect(panner); panner.connect(ctx.destination); osc.start(t); osc.stop(t + dur + 0.05); } catch { /* optional */ }
  };
  const toneRef = useRef(tone); toneRef.current = tone;
  const buzzRef = useRef(buzz); buzzRef.current = buzz;
  // 2. Heartbeat: faster and louder as the signal rises.
  useEffect(() => {
    if (!searching) return;
    let id = 0;
    const beat = () => { const s = signalRef.current; toneRef.current(55, 0.12, 0.05 + s * 0.12); window.setTimeout(() => toneRef.current(48, 0.14, 0.04 + s * 0.1), 160); if (s > 0.4) buzzRef.current(25); id = window.setTimeout(beat, heartbeatGap(s)); };
    beat();
    return () => window.clearTimeout(id);
  }, [searching]);
  // 1. Jump scare: a sudden glimpse at a screen edge every ~16–28s while searching.
  useEffect(() => {
    if (!searching) return;
    let id = 0;
    const next = () => { id = window.setTimeout(() => { const side = Math.random() < 0.5 ? 'left' : 'right'; setScare({ side, seq: Date.now() }); toneRef.current(900, 0.35, 0.12, side === 'left' ? -0.8 : 0.8, 'sawtooth', 120); buzzRef.current([80, 40, 140]); mascotCue('scared', 1200); window.setTimeout(() => setScare(null), 650); next(); }, 16000 + Math.random() * 12000); };
    next();
    return () => window.clearTimeout(id);
  }, [searching]);
  // 4. Whispers come from the side the ghost is hiding on.
  useEffect(() => {
    if (!searching || !prefs.whispers) return;
    const lines = ['idhar hoon…', 'hehehe…', 'peeche dekho…', 'tum late ho…', 'pakad ke dikhao…'];
    const id = window.setInterval(() => { const pan = whisperPan(aimViewRef.current.dy); toneRef.current(420 + Math.random() * 200, 0.9, 0.05, pan, 'triangle', 180); setWhisperSide({ text: lines[Math.floor(Math.random() * lines.length)]!, side: pan, seq: Date.now() }); }, 7000);
    return () => window.clearInterval(id);
  }, [searching, prefs.whispers]);
  // 3. Torch battery drains while searching.
  useEffect(() => {
    if (!searching) return;
    const id = window.setInterval(() => setBattery(b => Math.max(0, b - BATTERY_DRAIN[difficulty])), 1000);
    return () => window.clearInterval(id);
  }, [searching, difficulty]);
  // 6. Decoy (Very Hard): the false trace drifts to a new spot every 9s.
  useEffect(() => {
    if (!searching || difficulty !== 'veryHard') return;
    const id = window.setInterval(() => { decoyRef.current = hideSpot(aimRef.current.yaw, cfg.pitch); }, 9000);
    return () => window.clearInterval(id);
  }, [searching, difficulty]); // eslint-disable-line react-hooks/exhaustive-deps
  // 5. Time limit: when it runs out the ghost escapes; progress and rewards are untouched.
  const timeLeft = phase === 'fight' && deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : null;
  useEffect(() => {
    if (timeLeft !== 0 || escaped) return;
    setEscaped(true); tone(300, 1.2, 0.1, 0, 'sawtooth', 60); buzz([200, 80, 200]); mascotCue('scared', 3000); stopCamera(); setStarted(false);
  }, [timeLeft]); // eslint-disable-line react-hooks/exhaustive-deps
  // 7. Rage phase visuals below 30% ghost health.
  const rage = phase === 'fight' && !!e && isRage(e.ghostHp, c.ghost.hp);
  useEffect(() => { if (rage) { tone(80, 1, 0.12, 0, 'sawtooth', 40); buzz([100, 50, 100, 50, 200]); } }, [rage]); // eslint-disable-line react-hooks/exhaustive-deps
  // 8. Story fragments: clue notes surface during the hunt.
  const fragments = c.clues.map(cl => `${cl.name}: ${cl.description}`);
  const fragment = phase === 'fight' && fragments.length && Math.floor(now / 6000) % 4 === 1 ? fragments[Math.floor(now / 24000) % fragments.length] : null;
  const cooldown = (at: number, duration: number) => Math.max(0, at + duration - now);
  // Presentation-only HUD readings derived from encounter state.
  const closeness = phase === 'fight' && e ? 1 - e.ghostHp / c.ghost.hp : 0;
  const emf = phase === 'fight' && !found ? Math.min(5, 0.3 + signal * 4.5 + ((now / 400) % 1) * 0.3) : phase === 'fight' ? Math.min(5, 1.2 + closeness * 3 + (revealed ? 1.2 : 0) + ((now / 400) % 1) * 0.4) : 0.4 + ((now / 900) % 1) * 0.3;
  const emfText = phase !== 'fight' ? 'Signal shaant hai… abhi' : !found ? (holding ? 'Pakad raha hai… hilo mat!' : signal > 0.5 ? 'Bahut paas… thoda aur' : signal > 0.15 ? 'Kuch hil raha hai…' : 'Signal kamzor… phone ghumao') : revealed ? 'Woh saamne hai — vaar karo!' : emf > 3 ? 'Woh bahut paas hai…' : 'Kuch hil raha hai…';
  const whispers = ['koi yahan hai…', 'peeche mat dekhna…', 'maine kuch nahi chura…', 'tum mujhe nahi pakad sakte…'];
  const whisper = whispers[Math.floor(now / 5000) % whispers.length];
  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    try { await track?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] }); setTorch(!torch); } catch { setCamError('Torch is not supported on this device.'); }
  };
  const actionLabel = c.ghost.mode === 'release' ? 'Expose' : 'Banish';
  return <div onPointerMove={dragAim} className={`relative min-h-screen touch-none overflow-hidden bg-background ${shaking ? 'hunt-shake' : ''}`}>
    {camera ? <video ref={videoRef} playsInline muted className={`absolute inset-0 h-full w-full object-cover ${!prefs.fx ? '' : vision === 'night' ? 'hunt-night' : vision === 'spirit' ? 'hunt-spirit' : 'hunt-cold'}`} /> : <><img src={cityScene} alt="Fictional practice encounter environment" width={1536} height={1024} className="scene-image absolute inset-0 h-full w-full" /><div className="scene-shade absolute inset-0" /></>}
    {phase === 'fight' && prefs.fx && <div className="spectral-sweep" />}
    {phase === 'fight' && effect && <div key={effect.sequence} className={`combat-flash ${effect.kind === 'damage' ? 'combat-damage' : ''}`} />}
    {camera && prefs.fx && <><div className="hunt-vignette pointer-events-none absolute inset-0" /><div className="hunt-fog pointer-events-none absolute inset-0" /><div className="hunt-glitch pointer-events-none absolute inset-0" /></>}
    {camera && <><div className="hunt-frame pointer-events-none absolute inset-3"><span /><span /><span /><span /></div><p className="hunt-rec pointer-events-none absolute left-5 top-5 font-display text-[10px] uppercase tracking-[0.3em] text-primary">● REC · {prefs.fx ? vision.toUpperCase() : 'RAW'}</p></>}
    {camera && <div className="absolute right-3 top-[38%] z-20 flex flex-col gap-2">
      <Button size="icon" variant="outline" aria-label="Camera settings" title="Camera settings" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(o => !o)} className="hunt-tool"><Settings2 /></Button>
      <Button size="icon" variant="outline" aria-label="Change vision mode" title="Vision: normal / night / spirit" disabled={!prefs.fx} onClick={() => setVision(v => v === 'cold' ? 'night' : v === 'night' ? 'spirit' : 'cold')} className="hunt-tool"><Eye /></Button>
      <Button size="icon" variant="outline" aria-label={torch ? 'Torch off' : 'Torch on'} title="Torch" onClick={() => void toggleTorch()} className={`hunt-tool ${torch ? 'text-signal' : ''}`}><Flashlight /></Button>
    </div>}
    {camera && settingsOpen && <div role="dialog" aria-label="Camera settings" className="hunt-tool absolute right-16 top-1/3 z-30 w-56 space-y-3 rounded-md border p-3">
      <p className="font-display text-xs uppercase tracking-widest text-ghost">Scanner settings</p>
      {([['fx', 'Visual effects'], ['whispers', 'Whisper captions'], ['shake', 'Screen shake']] as const).map(([k, label]) => <label key={k} className="flex items-center justify-between gap-2 text-sm"><span>{label}</span><Switch checked={prefs[k]} onCheckedChange={v => setPref(k, v)} aria-label={label} /></label>)}
      <p className="text-[10px] text-muted-foreground">Sirf dikhawat badalti hai — fight ka result nahi.</p>
    </div>}
    {phase === 'fight' && camera && prefs.fx && <div className="hunt-radar pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
    {camera && <div className="pointer-events-none absolute bottom-36 left-3 z-10 w-28 rounded-md bg-background/40 p-1.5 backdrop-blur"><p className="font-display text-[10px] uppercase tracking-widest text-ghost">EMF · {emf.toFixed(1)}</p><div className="mt-1 flex gap-0.5">{[0,1,2,3,4].map(i => <span key={i} className={`h-3 flex-1 rounded-sm ${emf > i ? (i >= 3 ? 'bg-primary' : 'bg-ghost') : 'bg-muted'} ${emf > i && i >= 3 ? 'animate-pulse' : ''}`} />)}</div><p className="mt-1 text-[10px] text-muted-foreground">{emfText}</p></div>}
    {phase === 'fight' && camera && prefs.whispers && !revealed && <p className="hunt-whisper pointer-events-none absolute left-1/2 top-[18%] -translate-x-1/2 text-center font-display text-sm uppercase tracking-[0.4em] text-ghost/70">{whisper}</p>}
    {searching && <div className="hunt-darkness pointer-events-none absolute inset-0 z-[5]" style={{ ['--torch-r' as string]: String(torchRadius(battery)) }} />}
    {rage && <div className="hunt-rage pointer-events-none absolute inset-0 z-[6]" />}
    {scare && <img key={scare.seq} src={ghostImg} alt="" aria-hidden="true" className={`hunt-scare pointer-events-none absolute z-30 ${scare.side === 'left' ? 'hunt-scare-left' : 'hunt-scare-right'}`} />}
    {whisperSide && searching && <p key={whisperSide.seq} className="hunt-whisper pointer-events-none absolute top-[26%] z-20 font-display text-sm uppercase tracking-[0.3em] text-ghost/80" style={{ left: `${50 + whisperSide.side * 32}%`, transform: 'translateX(-50%)' }}>{whisperSide.side < -0.2 ? '← ' : ''}{whisperSide.text}{whisperSide.side > 0.2 ? ' →' : ''}</p>}
    {fragment && <p className="hunt-fragment pointer-events-none absolute inset-x-6 top-[60%] z-20 mx-auto max-w-sm rounded-md bg-background/60 px-3 py-2 text-center text-[11px] italic text-muted-foreground backdrop-blur-sm">📜 {fragment}</p>}
    <div className="scanlines pointer-events-none absolute inset-0" />
    {(phase === 'fight' || (phase === 'won' && started)) && e && <><ClientOnly fallback={null}><Suspense fallback={null}><Ghost3D caseId={c.id} visibility={phase === 'won' ? 1 : ghostVisibility} style={{ transform: `translate(${ghostShift.x * 50}vw, ${ghostShift.y * 40}svh)`, transition: found ? 'transform .5s ease' : 'transform .12s linear' }} name={c.ghost.name} closeness={1 - e.ghostHp / c.ghost.hp} revealed={revealed} defeated={phase === 'won'} cue={effect ? { kind: effect.kind === 'damage' ? 'attack' : effect.kind === 'strike' ? 'hit' : effect.kind === 'dodge' ? 'disappear' : 'hit', sequence: effect.sequence } : null} /></Suspense></ClientOnly>{phase === 'fight' && <div className="absolute right-2 top-1/3 z-20 flex flex-col gap-2">
      {!usedPower.torch && !found && <ClientOnly fallback={null}><Suspense fallback={null}><PowerUp3D kind="torch" label="Mashaal: signal tez" onPick={() => pickPower('torch')} /></Suspense></ClientOnly>}
      {!usedPower.energy && found && <ClientOnly fallback={null}><Suspense fallback={null}><PowerUp3D kind="energy" label="Energy: +20 health" onPick={() => { sound(990); setUsedPower(u => ({ ...u, energy: true })); mascotCue('celebrate', 1500); void act({ caseId: c.id, kind: 'energy' }); }} /></Suspense></ClientOnly>}
      {!usedPower.charm && <ClientOnly fallback={null}><Suspense fallback={null}><PowerUp3D kind="charm" label="Tabeez: turant lock" onPick={() => pickPower('charm')} /></Suspense></ClientOnly>}
      {now < boostUntil && <span className="rounded-full bg-background/70 px-2 py-0.5 text-[10px] text-ghost">🔦 {Math.ceil((boostUntil - now) / 1000)}s</span>}
      {now < charmUntil && <span className="rounded-full bg-background/70 px-2 py-0.5 text-[10px] text-ghost">🧿 {Math.ceil((charmUntil - now) / 1000)}s</span>}
    </div>}{phase === 'fight' && <div className="pointer-events-none absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ghost/60" />}</>}
    {phase === 'fight' && e && <button type="button" aria-label={`Tap ghost to ${actionLabel.toLowerCase()}`} disabled={!found || busy || cooldown(e.strikeAt, 700) > 0} onPointerDown={ev => { const r = ev.currentTarget.getBoundingClientRect(); setTapMark({ x: ev.clientX - r.left, y: ev.clientY - r.top, sequence: Date.now() }); void command('strike'); }} className="ghost-tap-target absolute z-20 cursor-crosshair touch-manipulation rounded-full">{tapMark && <span key={tapMark.sequence} className="ghost-tap-mark" style={{ left: tapMark.x, top: tapMark.y }} />}</button>}
    <div className="relative z-10 mx-auto flex min-h-screen max-w-md flex-col px-4 py-4">
      <div className="flex items-center justify-between gap-2 text-xs"><Link to="/case/$caseId" params={{ caseId }} onClick={stopCamera} className="text-muted-foreground">← Exit</Link><span className="font-display text-ghost">SCANNER · {camera ? 'CAMERA OVERLAY' : 'PRACTICE'}</span><Button variant="ghost" size="icon" title={muted ? 'Enable all sound' : 'Mute all sound'} aria-label={muted ? 'Enable all sound' : 'Mute all sound'} aria-pressed={muted} onClick={toggleSound}>{muted ? <VolumeX /> : <Volume2 />}</Button></div>
      {(error || guestError) && <div role="alert" className="mt-3 bg-background/90 p-3 text-sm text-primary"><p>{error ?? guestError}</p>{error && <Button variant="outline" size="sm" onClick={retry}>Retry connection</Button>}</div>}
      {phase === 'fight' && e && <div className="mt-2 flex items-center gap-2 rounded-full bg-background/45 px-3 py-1.5 backdrop-blur-sm">
        <div className="min-w-0 flex-1"><div className="flex justify-between gap-1 text-[10px] leading-tight"><span className="truncate text-primary">{c.ghost.name}</span><span className="tabular-nums">{e.ghostHp}</span></div><Bar value={e.ghostHp} max={c.ghost.hp} tone="primary" /></div>
        <div className="min-w-0 flex-1"><div className="flex justify-between gap-1 text-[10px] leading-tight"><span className="text-ghost">You</span><span className="tabular-nums">{e.hp}</span></div><Bar value={e.hp} max={100} tone="ghost" /></div>
        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Pause encounter" title="Pause encounter" disabled={busy} onClick={() => void pause()}><Pause /></Button>
      </div>}
      {phase === 'fight' && <div className="mt-1 flex items-center justify-center gap-3 text-[10px] uppercase tracking-widest">{timeLeft !== null && <span className={`tabular-nums ${timeLeft <= 15 ? 'animate-pulse text-primary' : 'text-signal'}`}>⏱ {timeLeft}s</span>}{searching && <span className={battery < 25 ? 'animate-pulse text-primary' : 'text-ghost'}>🔋 {Math.round(battery)}%</span>}{rage && <span className="animate-pulse text-primary">Ghost gusse mein!</span>}</div>}
      <div className="flex-1" />
      {phase === 'paused' && <section className="border-t border-ghost bg-background/95 py-6"><h1 className="font-display text-2xl">Encounter paused</h1><p className="mt-3 text-sm text-muted-foreground">Health and combat timers are frozen. Resume within 15 minutes; up to 5 pauses per attempt.</p><Button disabled={busy} onClick={() => void resume()} className="mt-4 w-full"><Play />Resume in practice mode</Button></section>}
       {phase === 'intro' && <section className="border-t border-ghost bg-background/90 py-6"><p className="text-xs uppercase text-primary">{c.id} · {camera ? 'Camera preview' : 'Ghost scanner'}</p><h1 className="font-display mt-2 text-2xl">{c.ghost.name}</h1>{isLocationCase && <p className="mt-2 text-sm text-ghost">Is location ka chor abhi bhi yahan bhatakta hai. Camera kholo, use dhoondo, aur khatam karo — kahani jeetne ke baad khulegi.</p>}{camera && <p role="status" className="mt-3 text-sm text-ghost">Live camera connected · Preview only</p>}{isGuest && <p className="mt-3 text-sm text-ghost">Guest Mode — sirf Case 001. Progress save nahi hoga; poora game ke liye sign up karein.</p>}{loading && !isGuest ? <p role="status" className="mt-3">Loading encounter…</p> : !allowed && <p className="mt-3 text-sm text-signal">{!user ? 'Guest sirf Case 001 khel sakte hain. Is ghost ke liye mobile se login karein.' : !isUnlocked(cases, save, c) ? 'This case is locked or unpublished.' : 'Camera ready to preview. Solve the evidence board to unlock the ghost encounter.'}</p>}{escaped && <p role="alert" className="mt-3 text-sm text-primary">Waqt khatam — ghost bhaag gaya! Dobara shikaar shuru karo.</p>}{camError && <p role="alert" className="mt-3 text-sm text-primary">{camError}</p>}<div role="radiogroup" aria-label="Difficulty" className="mt-4 grid grid-cols-3 gap-2">{(Object.keys(DIFFICULTY) as Difficulty[]).map(d => <Button key={d} type="button" role="radio" aria-checked={difficulty === d} variant={difficulty === d ? 'default' : 'outline'} onClick={() => chooseDifficulty(d)} className="h-10 text-xs">{DIFFICULTY[d].label}</Button>)}</div><p className="mt-1 text-[11px] text-muted-foreground">{difficulty === 'easy' ? 'Bada signal area, disha ka ishara milega.' : difficulty === 'hard' ? 'Chhota signal area, ghost dheere jagah badalta hai, kabhi bhaag jaata hai, aur uska vaar zyada dukhta hai.' : 'Bahut chhota area, ghost tez bhaagta aur tim-timata hai; uski health aur vaar sabse zyada.'}</p><div className="mt-4 space-y-2">{camera && !allowed ? <div className="space-y-2">{!user && !isGuest && <p role="alert" className="text-sm text-signal">Camera chal raha hai, par shikaar shuru karne ke liye sign in zaroori hai.</p>}<Button variant="outline" onClick={stopCamera} className="h-12 w-full"><CameraOff />Close camera</Button></div> : <Button disabled={busy || requesting || loading} onClick={() => void startAR()} className="h-12 w-full"><Camera />{requesting ? 'Opening camera…' : allowed ? 'Start camera encounter' : 'Open live camera'}</Button>}{!allowed && !isLocationCase && isUnlocked(cases, save, c) && user && <Button asChild variant="outline" className="h-12 w-full"><Link to="/case/$caseId/evidence" params={{ caseId }}><FolderSearch />Solve evidence board</Link></Button>}{!user && !isGuest ? <Button asChild className="h-12 w-full"><Link to="/auth">Sign in to start the hunt</Link></Button> : <Button disabled={!allowed || busy || requesting} variant="outline" onClick={() => void begin()} className="h-12 w-full border-ghost text-ghost">Practice Mode (no camera)</Button>}{isGuest && <Button asChild variant="outline" className="h-12 w-full"><Link to="/auth">Sign up free — sabhi levels unlock karein</Link></Button>}</div><p className="mt-3 text-xs text-muted-foreground">Camera video stays on your device and is never recorded. Stay in a safe indoor space; never play while walking on a road, driving or on stairs. Contains sudden scares, flashing effects and vibration — you can turn effects off in settings. This is a camera overlay, not spatial AR tracking.</p></section>}
      {phase === 'fight' && !found && <div className="pointer-events-none mb-3 text-center"><p className="font-display text-xs uppercase tracking-[0.3em] text-ghost">{holding ? 'Lock ho raha hai…' : 'Ghost chhupa hai'}</p><p className="mt-1 text-[11px] text-muted-foreground">Phone ghumao ya screen par ungli se kheencho — signal badhega to ghost dikhega</p><div className="mx-auto mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-muted"><div className="h-full bg-ghost transition-[width]" style={{ width: `${Math.round(signal * 100)}%` }} /></div>{signal < 0.75 && <p className={`mt-1 font-display text-ghost ${difficulty === 'easy' ? 'text-3xl' : 'text-xl opacity-70'}`}>{Math.abs(aimView.dy) > Math.abs(aimView.dp) ? (aimView.dy > 0 ? '→' : '←') : (aimView.dp > 0 ? '↑' : '↓')}</p>}<p className="mt-1 text-[11px] text-ghost">Signal {Math.round(signal * 100)}% · ghost tab tak vaar nahi karega jab tak mil na jaye</p></div>}
      {phase === 'fight' && e && <p aria-live="polite" className="mx-auto mb-2 max-w-full truncate rounded-full bg-background/50 px-3 py-1 text-center text-[11px] text-muted-foreground backdrop-blur-sm">{e.log}</p>}
      {phase === 'fight' && e && <div className="grid grid-cols-3 gap-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:gap-3"><Button aria-label="Scan" disabled={busy || cooldown(e.scanAt,5000)>0} variant="outline" onClick={() => void command('scan')} className="h-14 flex-col sm:h-16 border-ghost text-ghost"><Radar /><span>{cooldown(e.scanAt,5000)>0 ? `${Math.ceil(cooldown(e.scanAt,5000)/1000)}s` : 'Scan'}</span></Button><Button disabled={!found || busy || cooldown(e.strikeAt,700)>0} onClick={() => void command('strike')} className="h-14 flex-col sm:h-16"><Zap />{found ? actionLabel : 'Dhundo'}</Button><Button aria-label="Dodge" disabled={busy || cooldown(e.dodgeAt,4000)>0} variant="outline" onClick={() => void command('dodge')} className="h-14 flex-col sm:h-16 border-ghost text-ghost"><Shield /><span>{cooldown(e.dodgeAt,4000)>0 ? `${Math.ceil(cooldown(e.dodgeAt,4000)/1000)}s` : 'Dodge'}</span></Button></div>}
      {phase === 'lost' && <section className="border-t border-primary bg-background/95 py-6"><h1 className="font-display text-2xl">You were overwhelmed</h1><p className="mt-3 text-sm">Catch your breath and try again.</p><Button disabled={busy} onClick={() => void begin()} className="mt-4 w-full">Retry (practice)</Button><Button variant="outline" className="mt-2 w-full" onClick={() => setStarted(false)}>Back to briefing</Button></section>}
      {phase === 'won' && <section className="max-h-[80vh] overflow-y-auto border-t border-ghost bg-background/95 py-6"><p className="text-xs uppercase text-ghost">Case Solved · {c.id}</p><h1 className="font-display mt-2 text-2xl">The ghost was {c.ghost.trueName}</h1><StoryPlayback text={c.reveal} caseId={c.id} />{isGuest ? <p className="mt-4 text-sm text-signal">Guest win! Progress save nahi hua — agle levels ke liye free account banayein.</p> : <><p className="mt-4 text-sm text-ghost">{save.xp} XP total · Saved online</p><p className="mt-1 text-xs text-muted-foreground">Rewards are granted only on your first solve.</p></>}<Button asChild className="mt-4 w-full"><Link to="/">Back to Case Map</Link></Button><Button asChild variant="outline" className="mt-2 w-full"><Link to="/profile">View Bestiary</Link></Button></section>}
    </div>
  </div>;
}
