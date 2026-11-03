import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import torchAsset from '@/assets/powerup-torch.glb.asset.json';
import charmAsset from '@/assets/powerup-charm.glb.asset.json';

export type PowerUpKind = 'torch' | 'charm' | 'energy';
export const POWERUP_MODELS: Partial<Record<PowerUpKind, string>> = { torch: torchAsset.url, charm: charmAsset.url };

function Item({ kind }: { kind: PowerUpKind }) {
  const { scene } = useGLTF(POWERUP_MODELS[kind] ?? '', true, true, l => { l.setMeshoptDecoder(MeshoptDecoder); });
  const ref = useRef<THREE.Group>(null);
  const box = new THREE.Box3().setFromObject(scene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const k = 1.6 / Math.max(size.x, size.y, size.z, 0.001);
  useFrame(({ clock }) => { const g = ref.current; if (!g) return; g.rotation.y = clock.elapsedTime * 1.4; g.position.y = Math.sin(clock.elapsedTime * 2) * 0.12; });
  return <group ref={ref}><group scale={k}><primitive object={scene} position={[-center.x, -center.y, -center.z]} /></group></group>;
}

/** Floating, tappable power-up. Presentation only: it eases the ghost search and never touches combat. */
export function PowerUp3D({ kind, label, onPick }: { kind: PowerUpKind; label: string; onPick: () => void }) {
  return <button type="button" onClick={onPick} aria-label={label} className="flex flex-col items-center rounded-full">
    <div className="h-20 w-20 drop-shadow-[0_0_12px_hsl(var(--ghost))]">
      {!POWERUP_MODELS[kind] ? <span className="flex h-full items-center justify-center text-4xl animate-bounce">🧪</span> : <Suspense fallback={<span className="text-3xl">{kind === 'torch' ? '🔦' : '🧿'}</span>}>
        <Canvas gl={{ alpha: true }} dpr={[1, 2]} camera={{ position: [0, 0, 3], fov: 40 }}>
          <ambientLight intensity={1.6} />
          <directionalLight position={[2, 3, 4]} intensity={2.4} />
          <Item kind={kind} />
        </Canvas>
      </Suspense>}
    </div>
    <span className="mt-1 rounded-full bg-background/70 px-2 py-0.5 text-[10px] font-semibold text-foreground">{label}</span>
  </button>;
}
