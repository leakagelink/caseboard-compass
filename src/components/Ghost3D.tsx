import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import ghostAsset from '@/assets/ghost-rigged.glb.asset.json';
import ghostImg from '@/assets/ghost.png';
import type { GhostCue } from './GhostAnimation';

type Props = { name: string; closeness: number; revealed: boolean; cue?: GhostCue; defeated?: boolean };

/** Procedural motion for the static ghost model — presentation only, never sends a combat action. */
function GhostModel({ closeness, revealed, cue, defeated }: Props) {
  const { scene } = useGLTF(ghostAsset.url, true, true, loader => { loader.setMeshoptDecoder(MeshoptDecoder); });
  const group = useRef<THREE.Group>(null);
  const born = useRef(performance.now());
  const cueRef = useRef<{ kind: string; start: number } | null>(null);
  const defeatStart = useRef<number | null>(null);

  const materials = useMemo(() => {
    const mats: THREE.MeshStandardMaterial[] = [];
    scene.traverse(obj => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.transparent = true;
        mat.emissive = new THREE.Color('#59d6ff');
        mat.emissiveIntensity = 0.35;
        mats.push(mat);
      }
    });
    return mats;
  }, [scene]);

  useEffect(() => { if (cue && !defeated) cueRef.current = { kind: cue.kind, start: performance.now() }; }, [cue?.sequence]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (defeated && defeatStart.current === null) defeatStart.current = performance.now(); }, [defeated]);

  useFrame(({ clock }) => {
    const g = group.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const nowMs = performance.now();
    const appearing = Math.min(1, (nowMs - born.current) / 1400);

    let scale = 1.9 * (1 + closeness * 0.8) * appearing;
    let y = -0.95 + Math.sin(t * 1.6) * 0.06;
    let z = 0;
    let rotY = Math.sin(t * 0.7) * 0.25;
    let rotZ = 0;
    let flash = 0;
    let opacity = revealed || appearing < 1 || defeated ? 0.92 : 0.18;

    const active = cueRef.current;
    if (active) {
      const p = (nowMs - active.start) / 1000;
      if (active.kind === 'attack' && p < 0.6) {
        const wave = Math.sin((p / 0.6) * Math.PI);
        z = -wave * 1.1; flash = wave * 0.9; rotZ = wave * 0.06;
      } else if (active.kind === 'hit' && p < 0.5) {
        rotZ = Math.sin(p * 40) * 0.09 * (1 - p / 0.5); flash = 1 - p / 0.5;
      } else if (active.kind === 'disappear' && p < 0.9) {
        opacity *= Math.abs(Math.cos((p / 0.9) * Math.PI));
      } else if (p >= 0.9) cueRef.current = null;
    }

    if (defeated && defeatStart.current !== null) {
      const p = Math.min(1, (nowMs - defeatStart.current) / 2500);
      y -= p * 1.4;
      rotY += p * 2.5;
      opacity = 0.92 * (1 - p);
      scale *= 1 - p * 0.3;
    }

    g.position.set(-0.16, y, z);
    g.rotation.set(0, rotY, rotZ);
    g.scale.setScalar(Math.max(0.001, scale));
    for (const m of materials) { m.opacity = opacity; m.emissiveIntensity = 0.35 + flash; }
  });

  return <group ref={group}><primitive object={scene} /></group>;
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

  return <div className="ghost-animation pointer-events-none ghost-animation-visible" aria-label={props.name}>
    <GLBBoundary fallback={still}>
      <Suspense fallback={still}>
        <Canvas gl={{ alpha: true, antialias: true }} camera={{ position: [0, 0.1, 2.6], fov: 40 }} style={{ background: 'transparent' }}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[2, 3, 4]} intensity={1.2} />
          <pointLight position={[0, 1, 2]} color="#59d6ff" intensity={6} />
          <GhostModel {...props} />
        </Canvas>
      </Suspense>
    </GLBBoundary>
  </div>;
}
