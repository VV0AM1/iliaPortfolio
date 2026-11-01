"use client";

import { ComponentRef, FC, MutableRefObject, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshDistortMaterial } from "@react-three/drei";

/**
 * One fixed canvas behind the whole page.
 * - The camera travels down the scene as the page scrolls, so shards and dust at
 *   different depths drift at different speeds (true 3D parallax).
 * - The chrome "core" follows the camera and glides to a pose declared by whichever
 *   section is in the middle of the viewport: <section data-core="x,y,z,scale">.
 *   x / y are fractions of the visible half-width / half-height at depth z (-1..1),
 *   so a pose lands in the same screen spot on any aspect ratio.
 */

const SCROLL_TO_WORLD = 0.0045;
const CAMERA_Z = 8;
const FOV = 35;
const INK = "#0b0b0d";
const EMBER = "#ff5a1f";
const BONE = "#ece6da";

type Pose = { x: number; y: number; z: number; s: number };
type Pointer = MutableRefObject<{ x: number; y: number }>;

const damp = THREE.MathUtils.damp;

function readPose(isMobile: boolean): Pose | null {
  const mid = window.innerHeight / 2;
  const sections = document.querySelectorAll<HTMLElement>("[data-core]");
  for (const el of sections) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom >= mid) {
      const raw = (isMobile && el.dataset.coreMobile) || el.dataset.core || "";
      const [x, y, z, s] = raw.split(",").map(Number);
      return { x, y, z, s };
    }
  }
  return null;
}

// Small deterministic PRNG so the layout is identical on every load.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const Rig: FC<{ pointer: Pointer }> = ({ pointer }) => {
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = state.camera;
    cam.position.y = damp(cam.position.y, -window.scrollY * SCROLL_TO_WORLD, 7, dt);
    cam.position.x = damp(cam.position.x, pointer.current.x * 0.35, 2.5, dt);
    cam.lookAt(cam.position.x * 0.4, cam.position.y + pointer.current.y * 0.15, 0);
  });
  return null;
};

const Core: FC<{ pointer: Pointer; isMobile: boolean }> = ({ pointer, isMobile }) => {
  const group = useRef<THREE.Group>(null!);
  const blob = useRef<THREE.Mesh>(null!);
  const shell = useRef<THREE.Mesh>(null!);
  const ring = useRef<THREE.Mesh>(null!);
  const material = useRef<ComponentRef<typeof MeshDistortMaterial>>(null!);
  const pose = useRef<Pose>({ x: 0.55, y: 0, z: 0, s: 1 });
  const frame = useRef(0);
  const lastScroll = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (frame.current++ % 5 === 0) pose.current = readPose(isMobile) ?? pose.current;
    const p = pose.current;
    const g = group.current;
    const aspect = state.size.width / state.size.height;
    const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * (CAMERA_Z - p.z);
    // Shrink on narrow-but-not-mobile viewports so the core never swallows the copy.
    const fit = isMobile ? 1 : THREE.MathUtils.clamp(aspect / 1.75, 0.6, 1);

    g.position.x = damp(g.position.x, p.x * halfH * aspect, 2.2, dt);
    g.position.y = damp(g.position.y, state.camera.position.y + p.y * halfH, 3.5, dt);
    g.position.z = damp(g.position.z, p.z, 2.2, dt);
    g.scale.setScalar(damp(g.scale.x, p.s * fit, 2.2, dt));
    g.rotation.y = damp(g.rotation.y, pointer.current.x * 0.7, 2, dt);
    g.rotation.x = damp(g.rotation.x, -pointer.current.y * 0.45, 2, dt);

    blob.current.rotation.y += dt * 0.18;
    blob.current.rotation.z += dt * 0.05;
    shell.current.rotation.x -= dt * 0.1;
    shell.current.rotation.y += dt * 0.14;
    ring.current.rotation.z += dt * 0.25;

    // Scroll speed agitates the liquid surface.
    const velocity = Math.abs(window.scrollY - lastScroll.current) / Math.max(dt, 0.001);
    lastScroll.current = window.scrollY;
    const targetDistort = 0.32 + Math.min(velocity / 4000, 0.3);
    material.current.distort = damp(material.current.distort, targetDistort, 3, dt);
  });

  return (
    <group ref={group} position={[2.4, 0, 0]}>
      <mesh ref={blob}>
        <icosahedronGeometry args={[1.25, 48]} />
        <MeshDistortMaterial
          ref={material}
          color={BONE}
          metalness={1}
          roughness={0.14}
          clearcoat={1}
          clearcoatRoughness={0.1}
          iridescence={0.35}
          iridescenceIOR={1.3}
          distort={0.32}
          speed={1.6}
        />
      </mesh>
      <mesh ref={shell} scale={1.75}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color={EMBER} wireframe transparent opacity={0.35} />
      </mesh>
      <mesh ref={ring} rotation={[Math.PI / 2.6, 0.3, 0]}>
        <torusGeometry args={[2.5, 0.006, 8, 160]} />
        <meshBasicMaterial color={BONE} transparent opacity={0.45} />
      </mesh>
      <mesh rotation={[Math.PI / 2.1, -0.5, 0]}>
        <torusGeometry args={[2.95, 0.004, 8, 160]} />
        <meshBasicMaterial color={EMBER} transparent opacity={0.3} />
      </mesh>
    </group>
  );
};

type ShardSpec = {
  kind: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  spin: number;
  variant: "chrome" | "ember" | "wire";
};

const Shards: FC<{ count: number }> = ({ count }) => {
  const group = useRef<THREE.Group>(null!);
  const shards = useMemo<ShardSpec[]>(() => {
    const rand = mulberry32(7);
    return Array.from({ length: count }, (_, i) => {
      const z = -1.5 - rand() * 10;
      const spread = 3.5 + (-z) * 0.55;
      const side = i % 2 === 0 ? 1 : -1;
      const roll = rand();
      return {
        kind: Math.floor(rand() * 4),
        position: [side * (1.6 + rand() * spread), 4 - rand() * 72, z],
        rotation: [rand() * Math.PI, rand() * Math.PI, 0],
        scale: 0.12 + rand() * 0.32,
        spin: (rand() - 0.5) * 0.6,
        variant: roll < 0.18 ? "ember" : roll < 0.4 ? "wire" : "chrome",
      };
    });
  }, [count]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const s = shards[i];
      child.rotation.x += dt * s.spin;
      child.rotation.y += dt * s.spin * 0.7;
      child.position.y = s.position[1] + Math.sin(t * 0.6 + i) * 0.12;
    });
  });

  return (
    <group ref={group}>
      {shards.map((s, i) => (
        <mesh key={i} position={s.position} rotation={s.rotation} scale={s.scale}>
          {s.kind === 0 && <octahedronGeometry args={[1, 0]} />}
          {s.kind === 1 && <torusGeometry args={[0.8, 0.28, 16, 48]} />}
          {s.kind === 2 && <boxGeometry args={[1.1, 1.1, 1.1]} />}
          {s.kind === 3 && <tetrahedronGeometry args={[1.1, 0]} />}
          {s.variant === "chrome" && <meshStandardMaterial color="#2c2b2f" metalness={1} roughness={0.22} />}
          {s.variant === "ember" && <meshStandardMaterial color={EMBER} metalness={0.4} roughness={0.35} />}
          {s.variant === "wire" && <meshBasicMaterial color={BONE} wireframe transparent opacity={0.35} />}
        </mesh>
      ))}
    </group>
  );
};

const Dust: FC<{ count: number }> = ({ count }) => {
  const positions = useMemo(() => {
    const rand = mulberry32(42);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 26;
      arr[i * 3 + 1] = 6 - rand() * 82;
      arr[i * 3 + 2] = -14 + rand() * 15;
    }
    return arr;
  }, [count]);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={BONE} size={0.025} sizeAttenuation transparent opacity={0.55} depthWrite={false} />
    </points>
  );
};

const Scene: FC = () => {
  const pointer = useRef({ x: 0, y: 0 });
  const [isMobile, setIsMobile] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-[1500ms]"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        dpr={[1, isMobile ? 1.5 : 1.75]}
        camera={{ position: [0, 0, CAMERA_Z], fov: FOV }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={() => setReady(true)}
      >
        <fog attach="fog" args={[INK, 9, 22]} />
        <ambientLight intensity={0.25} />
        <directionalLight position={[4, 6, 5]} intensity={1.4} color={BONE} />
        <pointLight position={[-5, -2, 2]} intensity={30} color={EMBER} />

        <Rig pointer={pointer} />
        <Core pointer={pointer} isMobile={isMobile} />
        <Shards count={isMobile ? 18 : 36} />
        <Dust count={isMobile ? 700 : 1600} />

        {/* Studio lighting baked into an env map locally — no HDR download. */}
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={0.5} color={BONE} scale={[30, 30, 1]} position={[0, 0, -12]} target={[0, 0, 0]} />
          <Lightformer form="ring" intensity={5} color={EMBER} scale={7} position={[-6, 1, -3]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={3} color={BONE} scale={[12, 2, 1]} position={[0, 6, 2]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={2} color="#ffffff" scale={[2, 9, 1]} position={[7, 0, 3]} target={[0, 0, 0]} />
          <Lightformer form="circle" intensity={2.5} color="#ff8a5c" scale={3} position={[3, -5, -2]} target={[0, 0, 0]} />
        </Environment>
      </Canvas>
    </div>
  );
};

export default Scene;
