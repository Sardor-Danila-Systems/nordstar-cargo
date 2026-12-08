"use client";

import { useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { box, merge, rbox } from "./geometry";
import { BOX } from "./spec";
import { seeded } from "../textures";

/* Standard 48 x 40 in GMA pallet: stringers along X, deck boards across. */
const P_LEN = 1.22;
const P_WID = 1.02;
const P_H = 0.121;
const CARTON = { x: 0.392, y: 0.33, z: 0.332 };

export type LoadState = { x: number; y: number; handle: number };

function palletGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (const z of [-0.47, 0, 0.47]) parts.push(box(P_LEN, 0.089, 0.038, 0, 0.016 + 0.0445, z));
  for (let i = 0; i < 7; i++) parts.push(box(0.089, 0.016, P_WID, -0.565 + (i * 1.13) / 6, P_H - 0.008, 0));
  for (const x of [-0.565, 0, 0.565]) parts.push(box(0.089, 0.016, P_WID, x, 0.008, 0));
  return merge(parts);
}

function cartonTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const rnd = seeded(99);
  ctx.fillStyle = "#c79f70";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,240,210,0.06)" : "rgba(90,60,30,0.06)";
    ctx.fillRect(rnd() * 256, rnd() * 256, 2, 1);
  }
  ctx.fillStyle = "rgba(170,130,85,0.9)";
  ctx.fillRect(112, 0, 32, 256);
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(112, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Carton matrices for one pallet, slightly hand-stacked. */
function cartonMatrices(seed: number, origin: THREE.Vector3) {
  const rnd = seeded(seed);
  const out: { m: THREE.Matrix4; tone: number }[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (let ly = 0; ly < 3; ly++) {
    for (let ix = 0; ix < 3; ix++) {
      for (let iz = 0; iz < 3; iz++) {
        const x = -P_LEN / 2 + CARTON.x / 2 + 0.012 + ix * (CARTON.x + 0.006) + (rnd() - 0.5) * 0.008;
        const z = -P_WID / 2 + CARTON.z / 2 + 0.006 + iz * (CARTON.z + 0.004) + (rnd() - 0.5) * 0.008;
        const y = P_H + CARTON.y / 2 + ly * (CARTON.y + 0.002);
        e.set(0, (rnd() - 0.5) * 0.02, 0);
        q.setFromEuler(e);
        const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z).add(origin), q, new THREE.Vector3(1, 1, 1));
        out.push({ m, tone: 0.9 + rnd() * 0.16 });
      }
    }
  }
  return out;
}

const STATIC_SLOTS: [number, number][] = [
  [1.22, -0.56],
  [2.5, -0.56],
  [3.78, -0.56],
  [5.06, -0.56],
  [6.34, -0.56],
  [2.5, 0.56],
  [3.78, 0.56],
  [5.06, 0.56],
  [6.34, 0.56],
];

/** The rest of the load, standing in the box. */
export function StaticLoad() {
  const meshes = useMemo(() => {
    const tex = cartonTexture();
    const cartonGeo = new THREE.BoxGeometry(CARTON.x, CARTON.y, CARTON.z);
    const cartonMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const palletGeo = palletGeometry();
    const palletMat = new THREE.MeshStandardMaterial({ color: "#b48a5c", roughness: 0.9 });
    const cartons = new THREE.InstancedMesh(cartonGeo, cartonMat, STATIC_SLOTS.length * 27);
    const pallets = new THREE.InstancedMesh(palletGeo, palletMat, STATIC_SLOTS.length);
    const color = new THREE.Color();
    let n = 0;
    STATIC_SLOTS.forEach(([x, z], i) => {
      const origin = new THREE.Vector3(x, BOX.floorY, z);
      pallets.setMatrixAt(i, new THREE.Matrix4().makeTranslation(origin.x, origin.y, origin.z));
      for (const c of cartonMatrices(10 + i, origin)) {
        cartons.setMatrixAt(n, c.m);
        cartons.setColorAt(n, color.setScalar(c.tone));
        n++;
      }
    });
    cartons.castShadow = true;
    cartons.receiveShadow = true;
    pallets.castShadow = true;
    return { cartons, pallets };
  }, []);
  return (
    <>
      <primitive object={meshes.pallets} />
      <primitive object={meshes.cartons} />
    </>
  );
}

/** The pallet that comes out, with its stretch wrap and the red pallet jack under it. */
export function MovingLoad({ load, laneZ = 0.56 }: { load: RefObject<LoadState>; laneZ?: number }) {
  const group = useRef<THREE.Group>(null);
  const handle = useRef<THREE.Group>(null);

  const parts = useMemo(() => {
    const tex = cartonTexture();
    const cartonGeo = new THREE.BoxGeometry(CARTON.x, CARTON.y, CARTON.z);
    const cartonMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
    const cartons = new THREE.InstancedMesh(cartonGeo, cartonMat, 27);
    const color = new THREE.Color();
    cartonMatrices(7, new THREE.Vector3()).forEach((c, i) => {
      cartons.setMatrixAt(i, c.m);
      cartons.setColorAt(i, color.setScalar(c.tone));
    });
    cartons.castShadow = true;
    cartons.receiveShadow = true;

    const red = new THREE.MeshStandardMaterial({ color: "#d61f2c", metalness: 0.35, roughness: 0.38 });
    const black = new THREE.MeshStandardMaterial({ color: "#16191e", roughness: 0.55 });
    const chrome = new THREE.MeshStandardMaterial({ color: "#e6e9ec", metalness: 1, roughness: 0.15 });

    // Jack: forks run along +X into the pallet; the pump and handle sit at the -X end.
    const forks = merge([
      rbox(1.16, 0.065, 0.165, 0.02),
      rbox(1.16, 0.065, 0.165, 0.02).translate(0, 0, -0.48),
    ]);
    forks.translate(0.58, 0.055, 0.24);
    const chassis = merge([box(0.26, 0.13, 0.66, -0.1, 0.09, 0), box(0.12, 0.2, 0.2, -0.2, 0.2, 0)]);
    const pump = new THREE.CylinderGeometry(0.065, 0.075, 0.3, 20);
    const ram = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12);
    const wheel = new THREE.CylinderGeometry(0.085, 0.085, 0.07, 20).rotateX(Math.PI / 2);
    const roller = new THREE.CylinderGeometry(0.035, 0.035, 0.12, 12).rotateX(Math.PI / 2);
    const shaft = new THREE.CylinderGeometry(0.019, 0.019, 1.02, 10);
    const loop = new THREE.TorusGeometry(0.12, 0.02, 10, 28);
    const grip = new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12).rotateX(Math.PI / 2);

    const pallet = palletGeometry();
    const palletMat = new THREE.MeshStandardMaterial({ color: "#b8905f", roughness: 0.9 });
    const wrapMat = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.2,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    });
    const wrap = new THREE.BoxGeometry(P_LEN + 0.016, 1.0, P_WID + 0.016);
    wrap.translate(0, P_H + 0.5, 0);

    return { cartons, red, black, chrome, forks, chassis, pump, ram, wheel, roller, shaft, loop, grip, pallet, palletMat, wrapMat, wrap };
  }, []);

  useFrame(() => {
    const l = load.current;
    if (!l) return;
    if (group.current) group.current.position.set(l.x, l.y, laneZ);
    if (handle.current) handle.current.rotation.z = l.handle;
  });

  return (
    <group ref={group}>
      <mesh geometry={parts.pallet} material={parts.palletMat} castShadow receiveShadow />
      <primitive object={parts.cartons} />
      <mesh geometry={parts.wrap} material={parts.wrapMat} renderOrder={2} />

      {/* Pallet jack, origin at the pallet's -X edge */}
      <group position={[-P_LEN / 2 - 0.02, 0, 0]}>
        <mesh geometry={parts.forks} material={parts.red} castShadow />
        <mesh geometry={parts.chassis} material={parts.red} castShadow />
        <mesh geometry={parts.pump} material={parts.red} position={[-0.22, 0.33, 0]} castShadow />
        <mesh geometry={parts.ram} material={parts.chrome} position={[-0.22, 0.52, 0]} />
        <mesh geometry={parts.wheel} material={parts.black} position={[-0.22, 0.085, 0.09]} castShadow />
        <mesh geometry={parts.wheel} material={parts.black} position={[-0.22, 0.085, -0.09]} castShadow />
        {[0.24, -0.24].map((z) => (
          <mesh key={z} geometry={parts.roller} material={parts.black} position={[1.08, 0.035, z]} />
        ))}
        <group ref={handle} position={[-0.22, 0.56, 0]}>
          <mesh geometry={parts.shaft} material={parts.black} position={[0, 0.51, 0]} castShadow />
          <mesh geometry={parts.loop} material={parts.red} position={[0, 1.12, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
          <mesh geometry={parts.grip} material={parts.black} position={[0, 1.24, 0]} />
        </group>
      </group>
    </group>
  );
}

export const PALLET = { length: P_LEN, width: P_WID, height: P_H };
