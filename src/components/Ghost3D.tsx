import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import ghostAsset from '@/assets/ghost-animated.glb.asset.json';
import wardenAsset from '@/assets/ghost-warden.glb.asset.json';
import queenAsset from '@/assets/ghost-queen.glb.asset.json';

/** Each case can have its own animated ghost model; unknown cases use the first chor ghost. */
export const GHOST_MODELS: Record<string, string> = { 'CASE-002': wardenAsset.url, 'CASE-003': queenAsset.url };
export const ghostModelFor = (caseId?: string) => (caseId && GHOST_MODELS[caseId]) || ghostAsset.url;
import ghostImg from '@/assets/ghost.png';
import type { GhostCue } from './GhostAnimation';

type Props = { name: string; closeness: number; revealed: boolean; cue?: GhostCue; defeated?: boolean; visibility?: number; style?: CSSProperties; caseId?: string };
type Clip = 'Idle' | 'Appearance' | 'Approach' | 'Attack' | 'HitReaction' | 'Dodge' | 'Defeat' | 'Taunt';

/** Cue kind → one-shot clip and playback speed (clips are 5s; combat cues need to be snappy). */
const CUE_CLIP: Record<string, { clip: Clip; speed: number }> = {
  attack: { clip: 'Attack', speed: 2.2 },
  hit: { clip: 'HitReaction', speed: 2.6 },
  disappear: { clip: 'Dodge', speed: 2.4 },
};

/** Animated ghost model — presentation only, never sends a combat action. */
function GhostModel({ closeness, revealed, cue, defeated, visibility, caseId }: Props) {
  const { scene, animations } = useGLTF(ghostModelFor(caseId), true, true, loader => { loader.setMeshoptDecoder(MeshoptDecoder); });
  const group = useRef<THREE.Group>(null);
  const { actions, mixer } = useAnimations(animations, group);
  const current = useRef<Clip | null>(null);
  const oneShot = useRef(false);
  const flashUntil = useRef(0);
  const defeatStart = useRef<number | null>(null);
  const baseRef = useRef<Clip>('Idle');

  const materials = useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    scene.traverse(obj => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.frustumCulled = false;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.depthWrite = true;
        mat.emissive = new THREE.Color('#bfefff');
        if (mat.map) mat.emissiveMap = mat.map;
        mat.emissiveIntensity = 0.45;
        mats.push(mat);
      }
    });
    return mats;
  }, [scene]);

  // Normalize every model to ~1 unit tall, feet at origin, so each case's ghost sits the same.
  const fit = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const h = box.max.y - box.min.y || 1;
    const k = 0.98 / h;
    return { k, y: -box.min.y * k };
  }, [scene]);

  const play = (clip: Clip, opts: { once?: boolean; speed?: number; fade?: number } = {}) => {
    const next = actions[clip];
    if (!next) return;
    const prev = current.current ? actions[current.current] : null;
    next.reset();
    next.setLoop(opts.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    next.clampWhenFinished = !!opts.once;
    next.timeScale = opts.speed ?? 1;
    next.play();
    if (prev && prev !== next) next.crossFadeFrom(prev, opts.fade ?? 0.25, false);
    current.current = clip;
    oneShot.current = !!opts.once;
  };

  baseRef.current = revealed && closeness > 0.35 ? 'Approach' : 'Idle';

  // Entrance, then return to the looping base clip whenever a one-shot finishes.
  useEffect(() => {
    play('Appearance', { once: true, speed: 1.6, fade: 0 });
    const onDone = () => { if (defeatStart.current === null) play(baseRef.current); };
    mixer.addEventListener('finished', onDone);
    return () => mixer.removeEventListener('finished', onDone);
  }, [actions, mixer]); // eslint-disable-line react-hooks/exhaustive-deps

  // Switch loop when reveal / closeness changes (not during one-shots).
  useEffect(() => {
    if (!oneShot.current && defeatStart.current === null && current.current !== baseRef.current) play(baseRef.current);
  }, [baseRef.current]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!cue || defeated) return;
    const m = CUE_CLIP[cue.kind];
    if (m) play(m.clip, { once: true, speed: m.speed, fade: 0.12 });
    if (cue.kind !== 'disappear') flashUntil.current = performance.now() + 450;
  }, [cue?.sequence]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (defeated && defeatStart.current === null) {
      defeatStart.current = performance.now();
      play('Defeat', { once: true, speed: 1.3, fade: 0.2 });
    }
  }, [defeated]); // eslint-disable-line react-hooks/exhaustive-deps

  // Occasional naughty taunt while lurking unrevealed.
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!oneShot.current && !revealed && defeatStart.current === null) play('Taunt', { once: true, speed: 1.4 });
    }, 9000);
    return () => window.clearInterval(id);
  }, [revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const nowMs = performance.now();
    let scale = 3.4 * (1 + closeness * 0.18);
    let opacity = defeated ? 1 : visibility ?? (revealed ? 1 : 0.78);
    const flash = Math.max(0, (flashUntil.current - nowMs) / 450);
    if (defeatStart.current !== null) {
      const p = Math.min(1, Math.max(0, (nowMs - defeatStart.current - 2200) / 1500));
      opacity = 1 - p;
      scale *= 1 - p * 0.2;
    }
    g.position.set(0, -scale * 0.5 - 0.05, 0);
    g.scale.setScalar(Math.max(0.001, scale));
    for (const m of materials) { m.opacity = opacity; m.emissiveIntensity = 0.45 + flash; m.transparent = opacity < 0.99; }
  });

  return <group ref={group}><group position={[0, fit.y, 0]} scale={fit.k}><primitive object={scene} /></group></group>;
}

class GLBBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** 3D ghost rendered over the camera feed; falls back to the still portrait without WebGL or with reduced motion. */
export function Ghost3D(props: Props) {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const still = <div className="ghost-animation pointer-events-none ghost-animation-visible"><img src={ghostImg} alt={props.name} width={768} height={1024} className="h-full w-full object-contain" /></div>;
  if (reducedMotion) return still;

  return <div className="ghost-3d pointer-events-none" style={props.style} aria-label={props.name}>
    <GLBBoundary fallback={still}>
      <Suspense fallback={still}>
        <Canvas gl={{ alpha: true, antialias: true }} dpr={[1, 2]} camera={{ position: [0, 0.1, 9], fov: 40 }} style={{ background: 'transparent' }}>
          <ambientLight intensity={1.4} />
          <hemisphereLight args={['#dff6ff', '#1a2433', 1.2]} />
          <directionalLight position={[2, 3, 4]} intensity={2.2} />
          <directionalLight position={[-3, 2, -2]} color="#59d6ff" intensity={2.5} />
          <pointLight position={[0, 1, 2]} color="#59d6ff" intensity={6} />
          <GhostModel {...props} />
        </Canvas>
      </Suspense>
    </GLBBoundary>
  </div>;
}
