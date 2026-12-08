"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Truck, createTruckState, GATE_STOWED, type TruckState } from "./truck/Truck";
import { MovingLoad, StaticLoad, type LoadState } from "./truck/Cargo";
import { BOX, GATE } from "./truck/spec";
import { SceneEffects } from "./SceneEffects";
import { createStageGridTexture } from "./textures";

const STAGE = "#eef1f5";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Local progress of p inside [a, b]. */
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Phase boundaries of the unloading story, in scroll progress. Shared with the captions. */
export const PHASES = {
  doorStart: 0.07,
  doorEnd: 0.27,
  gateOut: [0.29, 0.37] as const,
  gateUnfold: [0.37, 0.47] as const,
  gateRise: [0.47, 0.56] as const,
  rollOut: [0.57, 0.69] as const,
  lower: [0.7, 0.85] as const,
  rollOff: [0.87, 0.99] as const,
};

const BED_Y = GATE.bedTop - GATE.thickness / 2;
const GROUND_Y = GATE.thickness / 2 + 0.002;
const GATE_X = -0.02;
const LOAD_IN_X = 1.22;
const LOAD_ON_GATE_X = -0.95;
const LOAD_OFF_X = -3.35;

/** Pure function: scroll progress to the state of every moving part. */
function applyStory(p: number, t: TruckState, load: LoadState, time: number) {
  // Door, with a small anticipation dip as the latch releases.
  const d = seg(p, PHASES.doorStart, PHASES.doorEnd);
  const dip = Math.sin(seg(p, PHASES.doorStart - 0.02, PHASES.doorStart + 0.02) * Math.PI) * -0.012;
  t.door = smooth(d) + dip;
  t.interior = smooth(seg(p, PHASES.doorStart + 0.04, PHASES.doorEnd + 0.02));

  // Liftgate: slide out, unfold over the top, rise to bed height, lower to the ground.
  const out = smooth(seg(p, ...PHASES.gateOut));
  const unfold = smooth(seg(p, ...PHASES.gateUnfold));
  const rise = smooth(seg(p, ...PHASES.gateRise));
  const lowerRaw = seg(p, ...PHASES.lower);
  const lower = smooth(lowerRaw);
  t.gate.x = lerp(GATE_STOWED.x, GATE_X, out);
  t.gate.fold = 1 - unfold;
  let gy = lerp(GATE_STOWED.y, BED_Y, rise);
  // Follow-through: a tiny settle as the platform meets the ground.
  const settle = lowerRaw >= 1 ? Math.sin(seg(p, PHASES.lower[1], PHASES.lower[1] + 0.02) * Math.PI) * 0.006 : 0;
  gy = lerp(gy, GROUND_Y, lower) + settle;
  // Anticipation: a slight lift before the platform starts down.
  gy += Math.sin(seg(p, PHASES.lower[0] - 0.012, PHASES.lower[0] + 0.012) * Math.PI) * 0.012;
  t.gate.y = gy;
  t.gate.tilt = smooth(seg(p, PHASES.lower[1] - 0.03, PHASES.lower[1])) * 0.028;

  // Load: rolls out onto the gate, rides it down, rolls off onto the ground.
  const roll = smooth(seg(p, ...PHASES.rollOut));
  const off = smooth(seg(p, ...PHASES.rollOff));
  const gateTop = gy + GATE.thickness / 2;
  let lx = lerp(LOAD_IN_X, LOAD_ON_GATE_X, roll);
  let ly = roll > 0 ? lerp(BOX.floorY, gateTop, clamp01((LOAD_IN_X - lx) / 0.6)) : BOX.floorY;
  if (p >= PHASES.lower[0]) ly = gateTop;
  if (off > 0) {
    lx = lerp(LOAD_ON_GATE_X, LOAD_OFF_X, off);
    // Leaves the gate tip (about x = -1.72) and steps down onto the ground.
    const down = clamp01((-1.45 - lx) / 0.5);
    ly = lerp(gateTop, 0.002, easeOut(down));
  }
  load.x = lx;
  load.y = ly;
  // Handle leans back before each pull (anticipation), relaxes as the load moves.
  const pull1 = Math.sin(seg(p, PHASES.rollOut[0] - 0.02, PHASES.rollOut[1]) * Math.PI);
  const pull2 = Math.sin(seg(p, PHASES.rollOff[0] - 0.02, PHASES.rollOff[1]) * Math.PI);
  const outside = clamp01((0.9 - lx) / 0.5);
  load.handle = 0.02 + 0.2 * outside + 0.42 * Math.max(pull1, pull2);

  // Hazards blink while the gate works.
  const working = p > PHASES.gateOut[0] - 0.01 && p < 0.995;
  t.hazard = working ? (Math.sin(time * 6.2) > 0 ? 1 : 0) : 0;
  t.brake = 0;
  t.headlights = 0.2;
}

type Key = { p: number; pos: [number, number, number]; look: [number, number, number] };
const KEYS: Key[] = [
  { p: 0, pos: [-9.6, 3.2, 9.4], look: [2.9, 2.0, 0] },
  { p: 0.27, pos: [-8.4, 3.1, 7.4], look: [1.2, 2.15, 0] },
  { p: 0.5, pos: [-8.2, 2.9, 7.0], look: [-0.2, 1.75, 0.2] },
  { p: 0.7, pos: [-7.9, 2.7, 6.6], look: [-0.6, 1.55, 0.35] },
  { p: 0.86, pos: [-8.3, 2.4, 6.5], look: [-0.9, 1.25, 0.35] },
  { p: 1, pos: [-10.2, 3.0, 8.0], look: [-0.7, 1.55, 0.2] },
];

function cameraAt(p: number, pos: THREE.Vector3, look: THREE.Vector3) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = smooth(clamp01((p - a.p) / (b.p - a.p)));
  pos.set(lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t));
  look.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t));
}

function Stage() {
  const grid = useMemo(() => createStageGridTexture(), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.001, 0]}>
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial color={STAGE} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.5, 0.001, 0]}>
        <planeGeometry args={[34, 34]} />
        <meshBasicMaterial map={grid} transparent depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial transparent opacity={0.22} color="#13294b" />
      </mesh>
    </>
  );
}

function Director({
  progress,
  truck,
  load,
}: {
  progress: RefObject<number>;
  truck: RefObject<TruckState>;
  load: RefObject<LoadState>;
}) {
  const { camera, size } = useThree();
  const current = useRef(progress.current ?? 0);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const time = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20);
    time.current += dt;
    const target = progress.current ?? 0;
    current.current += (target - current.current) * (1 - Math.exp(-dt * 7));
    const p = current.current;
    if (truck.current && load.current) applyStory(p, truck.current, load.current, time.current);

    cameraAt(p, pos, look);
    const aspect = size.width / Math.max(1, size.height);
    const k = aspect < 0.85 ? 1.75 : aspect < 1.15 ? 1.3 : 1;
    pos.sub(look).multiplyScalar(k).add(look);
    camera.position.copy(pos);
    camera.lookAt(look);
  });
  return null;
}

export default function UnloadScene({ progress, still = false }: { progress: RefObject<number>; still?: boolean }) {
  const truck = useRef<TruckState>(createTruckState());
  const load = useRef<LoadState>({ x: LOAD_IN_X, y: BOX.floorY, handle: 0.02 });
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(still);

  useEffect(() => {
    if (still) return;
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [still]);

  return (
    <div ref={wrap} className="absolute inset-0">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        frameloop={visible ? "always" : "never"}
        camera={{ fov: 30, near: 0.3, far: 220, position: [-10.8, 3.7, 10.2] }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        aria-hidden
      >
        <color attach="background" args={[STAGE]} />
        <fog attach="fog" args={[STAGE, 26, 70]} />
        <hemisphereLight args={["#f4f7fb", "#c9d0da", 1.1]} />
        <directionalLight
          position={[-9, 15, 11]}
          intensity={2.4}
          color="#ffffff"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-9}
          shadow-camera-right={13}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <Environment resolution={256} frames={1}>
          <Lightformer form="rect" intensity={2.2} color="#ffffff" scale={[24, 10]} position={[-14, 10, 12]} target={[2, 1, 0]} />
          <Lightformer form="rect" intensity={1.6} color="#eef3fa" scale={[30, 30]} position={[0, 24, 0]} rotation={[Math.PI / 2, 0, 0]} />
          <Lightformer form="rect" intensity={1.2} color="#f6f1ea" scale={[24, 8]} position={[16, 6, -14]} target={[2, 1, 0]} />
          <Lightformer form="rect" intensity={1.4} color="#ffffff" scale={[8, 30]} position={[-16, 6, -10]} target={[2, 1, 0]} />
          <Lightformer form="rect" intensity={0.6} color="#d8dde4" scale={[60, 60]} position={[0, -8, 0]} rotation={[-Math.PI / 2, 0, 0]} />
        </Environment>

        <Stage />
        <Truck state={truck} interior>
          <StaticLoad />
          <MovingLoad load={load} />
        </Truck>
        <Director progress={progress} truck={truck} load={load} />
        <SceneEffects aoRadius={1.1} aoIntensity={2.6} vignette={0.12} bloom={0.25} />
      </Canvas>
    </div>
  );
}
