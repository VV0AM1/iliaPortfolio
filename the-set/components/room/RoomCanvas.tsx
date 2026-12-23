'use client';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { Room } from './Room';

export default function RoomCanvas({ awake, ...props }: { awake: boolean; tall: boolean; onReady: () => void; onPick: (i: number) => void }) {
  return (
    <Canvas flat frameloop={awake ? 'always' : 'never'} dpr={[1, 2]} camera={{ fov: 43, near: 0.05, far: 160 }} style={{ position: 'absolute', inset: 0, touchAction: 'pan-y' }} gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NoToneMapping }} aria-hidden>
      <Room key={props.tall ? 't' : 'w'} {...props} />
    </Canvas>
  );
}
