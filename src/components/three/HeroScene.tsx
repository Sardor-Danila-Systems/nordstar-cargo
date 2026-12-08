"use client";

/* eslint-disable react-hooks/immutability -- three.js objects (textures, materials, vectors) are
   mutated inside useFrame on purpose: that is how React Three Fiber animates without re-rendering. */

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Truck, createTruckState, type TruckState } from "./truck/Truck";
import { TRUCK_CENTER_X, WHEEL } from "./truck/spec";
import { Sky } from "./Sky";
import { SceneEffects } from "./SceneEffects";
import { createFieldTexture, createGlowTexture, createRoadTexture, seeded } from "./textures";

const SPEED = 17; // m/s, world speed past the truck
const ROAD_TILE = 24;
const FIELD_TILE = 80;
const HORIZON = "#eee6d9";

type Shared = {
  distance: number;
  running: boolean;
  pointer: THREE.Vector2;
  intro: number;
};

/** A group of evenly repeated items that slides backward and wraps, so it looks endless. */
function useWrap(ref: React.RefObject<THREE.Object3D | null>, shared: React.RefObject<Shared>, period: number) {
  useFrame(() => {
    if (ref.current && shared.current) ref.current.position.x = -(shared.current.distance % period);
  });
}

function Road({ shared }: { shared: React.RefObject<Shared> }) {
  const tex = useMemo(() => {
    const t = createRoadTexture();
    t.repeat.set(900 / ROAD_TILE, 1);
    return t;
  }, []);
  useFrame(() => {
    if (shared.current) tex.offset.x = (shared.current.distance / ROAD_TILE) % 1;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, -1.85]} receiveShadow>
      <planeGeometry args={[900, 9.7]} />
      <meshStandardMaterial map={tex} roughness={0.92} metalness={0} />
    </mesh>
  );
}

function Fields({ shared }: { shared: React.RefObject<Shared> }) {
  const tex = useMemo(() => {
    const t = createFieldTexture();
    t.repeat.set(1600 / FIELD_TILE, 1600 / FIELD_TILE);
    return t;
  }, []);
  useFrame(() => {
    if (shared.current) tex.offset.x = (shared.current.distance / FIELD_TILE) % 1;
  });
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[1600, 1600]} />
      <meshStandardMaterial map={tex} roughness={1} color="#f4efe2" />
    </mesh>
  );
}

function Guardrail({ shared }: { shared: React.RefObject<Shared> }) {
  const group = useRef<THREE.Group>(null);
  useWrap(group, shared, 2);
  const count = 110;
  const posts = useMemo(() => {
    const g = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.1, 0.75, 0.1),
      new THREE.MeshStandardMaterial({ color: "#9aa1a9", metalness: 0.6, roughness: 0.45 }),
      count,
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
      m.makeTranslation(-150 + i * 2, 0.375, -7.55);
      g.setMatrixAt(i, m);
    }
    g.castShadow = true;
    return g;
  }, []);
  return (
    <>
      <group ref={group}>
        <primitive object={posts} />
      </group>
      <mesh position={[-40, 0.62, -7.47]} castShadow>
        <boxGeometry args={[240, 0.3, 0.06]} />
        <meshStandardMaterial color="#c3c9cf" metalness={0.75} roughness={0.3} />
      </mesh>
    </>
  );
}

function Delineators({ shared }: { shared: React.RefObject<Shared> }) {
  const group = useRef<THREE.Group>(null);
  useWrap(group, shared, 32);
  const items = useMemo(() => Array.from({ length: 9 }, (_, i) => -160 + i * 32 + 16), []);
  return (
    <group ref={group}>
      {items.map((x) => (
        <group key={x} position={[x, 0, 3.75]}>
          <mesh position={[0, 0.6, 0]} castShadow>
            <boxGeometry args={[0.09, 1.2, 0.09]} />
            <meshStandardMaterial color="#f1f2f0" roughness={0.6} />
          </mesh>
          <mesh position={[0.046, 1.05, 0]}>
            <boxGeometry args={[0.01, 0.16, 0.07]} />
            <meshStandardMaterial color="#e0a23a" emissive="#ffb347" emissiveIntensity={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function PowerLine({ shared }: { shared: React.RefObject<Shared> }) {
  const group = useRef<THREE.Group>(null);
  const spacing = 52;
  useWrap(group, shared, spacing);
  const poles = useMemo(() => Array.from({ length: 12 }, (_, i) => -380 + i * spacing), []);
  const wires = useMemo(() => {
    const pts: number[] = [];
    for (const x of poles) {
      for (const dz of [-1.1, 0, 1.1]) {
        const y0 = dz === 0 ? 10.4 : 9.75;
        for (let k = 0; k < 16; k++) {
          const t0 = k / 16;
          const t1 = (k + 1) / 16;
          const sag = (t: number) => y0 - Math.sin(t * Math.PI) * 0.9;
          pts.push(x + t0 * spacing, sag(t0), -34 + dz, x + t1 * spacing, sag(t1), -34 + dz);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, [poles]);
  return (
    <group ref={group}>
      {poles.map((x) => (
        <group key={x} position={[x, 0, -34]}>
          <mesh position={[0, 5.3, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.17, 10.6, 10]} />
            <meshStandardMaterial color="#7d6a55" roughness={0.9} />
          </mesh>
          <mesh position={[0, 9.75, 0]}>
            <boxGeometry args={[0.14, 0.14, 2.6]} />
            <meshStandardMaterial color="#6f5f4c" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <lineSegments geometry={wires}>
        <lineBasicMaterial color="#4a505a" transparent opacity={0.35} />
      </lineSegments>
    </group>
  );
}

/** Distant woodland edges: periodic silhouettes that slide with the world and wrap seamlessly. */
function Treelines({ shared }: { shared: React.RefObject<Shared> }) {
  const near = useRef<THREE.Group>(null);
  const far = useRef<THREE.Group>(null);
  const period = 300;
  useWrap(near, shared, period);
  useFrame(() => {
    if (far.current && shared.current) far.current.position.x = -((shared.current.distance * 0.82) % period);
  });
  const geos = useMemo(() => {
    const make = (z: number, base: number, amp: number, seed: number, dark: string, light: string) => {
      const rnd = seeded(seed);
      const ks = [3, 5, 9, 14, 23, 37, 61];
      const phases = ks.map(() => rnd() * Math.PI * 2);
      const weights = [0.32, 0.22, 0.17, 0.12, 0.09, 0.05, 0.03];
      const f = (x: number) =>
        ks.reduce((acc, k, i) => acc + weights[i] * Math.sin((2 * Math.PI * k * x) / period + phases[i]), 0);
      const pos: number[] = [];
      const col: number[] = [];
      const idx: number[] = [];
      const cDark = new THREE.Color(dark);
      const cLight = new THREE.Color(light);
      const step = 1.5;
      const n = Math.round((period * 3) / step);
      for (let i = 0; i <= n; i++) {
        const x = -period * 1.5 + i * step;
        const h = Math.max(1.5, base + amp * f(x) + Math.abs(Math.sin(x * 0.9)) * 0.8);
        const jitter = Math.sin(x * 0.37) * 1.6;
        pos.push(x, -0.5, z + jitter, x, h, z + jitter);
        col.push(cDark.r, cDark.g, cDark.b, cLight.r, cLight.g, cLight.b);
        if (i < n) {
          const k = i * 2;
          idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      return g;
    };
    return {
      near: make(-66, 4.6, 3.4, 4, "#5d6c4a", "#8d9a6c"),
      far: make(-132, 6.5, 4.5, 8, "#7d8a70", "#a6b096"),
    };
  }, []);
  return (
    <>
      <group ref={far}>
        <mesh geometry={geos.far}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
        </mesh>
      </group>
      <group ref={near}>
        <mesh geometry={geos.near}>
          <meshBasicMaterial vertexColors side={THREE.DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

function Hills() {
  const rings = useMemo(() => {
    const make = (radius: number, base: number, amp: number, seed: number, color: string) => {
      const rnd = seeded(seed);
      const seg = 220;
      const phases = Array.from({ length: 5 }, () => rnd() * Math.PI * 2);
      const pos: number[] = [];
      const idx: number[] = [];
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        let h = base;
        h += amp * 0.55 * (0.5 + 0.5 * Math.sin(a * 3 + phases[0]));
        h += amp * 0.3 * (0.5 + 0.5 * Math.sin(a * 7 + phases[1]));
        h += amp * 0.15 * (0.5 + 0.5 * Math.sin(a * 17 + phases[2]));
        const x = Math.cos(a) * radius;
        const z = Math.sin(a) * radius;
        pos.push(x, -2, z, x, h, z);
        if (i < seg) {
          const k = i * 2;
          idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      return { g, color };
    };
    return [make(330, 4, 24, 3, "#aebdc4"), make(480, 12, 44, 9, "#c4d0d8")];
  }, []);
  return (
    <>
      {rings.map((r, i) => (
        <mesh key={i} geometry={r.g}>
          <meshBasicMaterial color={r.color} side={THREE.DoubleSide} fog={false} />
        </mesh>
      ))}
    </>
  );
}

function Clouds() {
  const tex = useMemo(() => createGlowTexture(), []);
  const clouds = useMemo(() => {
    const rnd = seeded(31);
    return Array.from({ length: 9 }, () => ({
      pos: [-200 - rnd() * 260, 70 + rnd() * 80, -240 + rnd() * 420] as [number, number, number],
      scale: [70 + rnd() * 90, 14 + rnd() * 12, 1] as [number, number, number],
      opacity: 0.35 + rnd() * 0.3,
    }));
  }, []);
  return (
    <>
      {clouds.map((c, i) => (
        <sprite key={i} position={c.pos} scale={c.scale}>
          <spriteMaterial map={tex} color="#ffffff" transparent opacity={c.opacity} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </>
  );
}

/** Drives the truck, the world and the camera. */
export type Shot = "hero" | "finale";

function Director({ shared, truck, shot }: { shared: React.RefObject<Shared>; truck: React.RefObject<TruckState>; shot: Shot }) {
  const truckGroup = useRef<THREE.Group>(null);
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  const smoothPointer = useMemo(() => new THREE.Vector2(), []);
  const time = useRef(0);

  useFrame((_, rawDelta) => {
    const s = shared.current;
    const t = truck.current;
    if (!s || !t) return;
    const dt = s.running ? Math.min(rawDelta, 1 / 20) : 0;
    time.current += dt;
    const tt = time.current;
    s.distance += SPEED * dt;
    s.intro = Math.min(1, s.intro + dt / 2.8);

    t.wheelSpin += (SPEED / WHEEL.radius) * dt;
    t.bobCab = 0.012 * Math.sin(tt * 7.3) + 0.005 * Math.sin(tt * 13.1 + 1.3);
    t.bobBox = 0.009 * Math.sin(tt * 6.1 + 0.8) + 0.004 * Math.sin(tt * 11.7);
    t.roll = 0.0025 * Math.sin(tt * 2.3);

    // Arrival: the truck comes up from the distance and settles into frame.
    const e = shot === "hero" ? 1 - Math.pow(1 - s.intro, 4) : 1;
    if (truckGroup.current) truckGroup.current.position.x = -TRUCK_CENTER_X - (1 - e) * 70;

    if (shot === "finale") {
      const fa = 50 * (Math.PI / 180);
      camera.position.set(Math.cos(fa) * 23 + 0.4, 1.55, Math.sin(fa) * 23);
      look.set(-0.6, 3.3, -0.2);
      camera.lookAt(look);
      return;
    }

    // Camera framing adapts to the aspect ratio so the truck sits in the lower half.
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 0.9;
    smoothPointer.lerp(s.pointer, 0.04);
    const dist = portrait ? 42 : aspect < 1.3 ? 31 : 25.5;
    const az = (portrait ? 33 : 38) * (Math.PI / 180) + smoothPointer.x * 0.045 + Math.sin(tt * 0.11) * 0.018;
    const camY = (portrait ? 2.6 : 2.05) + smoothPointer.y * 0.22 + Math.sin(tt * 0.17) * 0.05;
    camera.position.set(Math.cos(az) * dist + 0.4, camY, Math.sin(az) * dist);
    look.set(0.2, portrait ? 6.2 : 4.55, -0.2);
    camera.lookAt(look);
  });

  return (
    <group ref={truckGroup}>
      <Truck state={truck} />
    </group>
  );
}

export default function HeroScene({ paused = false, shot = "hero" }: { paused?: boolean; shot?: Shot }) {
  const shared = useRef<Shared>({ distance: 0, running: true, pointer: new THREE.Vector2(), intro: 0 });
  const truck = useRef<TruckState>(createTruckState());
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    shared.current.running = !paused;
  }, [paused]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      shared.current.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  const golden = shot === "finale";
  const sun: [number, number, number] = golden ? [52, 15, 46] : [26, 40, 34];
  const horizon = golden ? "#f2d6b3" : HORIZON;

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={visible && !paused ? "always" : "demand"}
        camera={{ fov: 27, near: 0.5, far: 1600, position: [18, 1.8, 14] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.02;
        }}
        aria-hidden
      >
        <Sky
          horizon={horizon}
          top={golden ? "#6d9bd2" : undefined}
          mid={golden ? "#c9d3df" : undefined}
          sunDirection={golden ? [0.72, 0.2, 0.64] : [0.55, 0.5, 0.42]}
          sunColor={golden ? "#ffd49c" : undefined}
        />
        <fog attach="fog" args={[horizon, 90, 520]} />
        <hemisphereLight args={["#dce9f7", "#b9a582", 1.05]} />
        <directionalLight
          position={sun}
          intensity={golden ? 3.6 : 3.1}
          color={golden ? "#ffcf96" : "#fff1de"}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-10}
          shadow-camera-right={10}
          shadow-camera-top={10}
          shadow-camera-bottom={-10}
          shadow-camera-near={1}
          shadow-camera-far={140}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={1.4} color="#dfeaf6" scale={[60, 60]} position={[0, 30, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="circle" intensity={9} color="#fff0d8" scale={8} position={[34, 30, 26]} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={1.8} color="#f2e5d1" scale={[80, 8]} position={[-40, 4, -30]} target={[0, 2, 0]} />
          <Lightformer form="rect" intensity={1.1} color="#cfdcec" scale={[80, 10]} position={[40, 6, 40]} target={[0, 2, 0]} />
          <Lightformer form="rect" intensity={2.4} color="#eaf2fb" scale={[70, 18]} position={[46, 9, 38]} target={[0, 2, 0]} />
          <Lightformer form="rect" intensity={1.6} color="#ffffff" scale={[30, 4]} position={[10, 22, 12]} target={[0, 1, 0]} />
          <Lightformer form="rect" intensity={0.5} color="#b7a587" scale={[80, 80]} position={[0, -12, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        </Environment>

        <Hills />
        <Clouds />
        <Fields shared={shared} />
        <Road shared={shared} />
        <Guardrail shared={shared} />
        <Delineators shared={shared} />
        <PowerLine shared={shared} />
        <Treelines shared={shared} />
        <Director shared={shared} truck={truck} shot={shot} />
        <SceneEffects aoRadius={1.6} aoIntensity={2.4} vignette={0.22} />
      </Canvas>
    </div>
  );
}
