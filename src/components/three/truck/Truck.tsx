"use client";

/* eslint-disable react-hooks/immutability -- three.js objects (textures, materials, vectors) are
   mutated inside useFrame on purpose: that is how React Three Fiber animates without re-rendering. */

import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { AXLE, BOX, CAB, DOOR, GATE, PALETTE } from "./spec";
import {
  box,
  cabinGeometry,
  fenderGeometry,
  FENDER_Z,
  grilleRingGeometry,
  HOOD_CENTER_W,
  hoodCenterGeometry,
  merge,
  rbox,
  rimGeometry,
  rimHolesGeometry,
  setBetween,
  tireGeometry,
} from "./geometry";
import { createTruckMaterials } from "./materials";
import {
  createDotTapeTexture,
  createEtrackTexture,
  createLiveryTexture,
  createRearDoorTexture,
  createTreadTexture,
  createWoodTexture,
  ensureDisplayFont,
} from "../textures";

export type TruckState = {
  wheelSpin: number;
  door: number;
  interior: number;
  gate: { x: number; y: number; fold: number; tilt: number };
  bobCab: number;
  bobBox: number;
  roll: number;
  headlights: number;
  brake: number;
  hazard: number;
};

export const GATE_STOWED = { x: 0.9, y: 0.6, fold: 1, tilt: 0 };

export function createTruckState(): TruckState {
  return {
    wheelSpin: 0,
    door: 0,
    interior: 0,
    gate: { ...GATE_STOWED },
    bobCab: 0,
    bobBox: 0,
    roll: 0,
    headlights: 1,
    brake: 0,
    hazard: 0,
  };
}

const DOOR_H = DOOR.top - DOOR.bottom;
const SLAT_H = DOOR_H / DOOR.slats;

function placeSlat(obj: THREE.Object3D, i: number, open: number) {
  const R = DOOR.trackRadius;
  const s = i * SLAT_H + SLAT_H / 2 + open * (DOOR_H + 0.12);
  let x: number;
  let y: number;
  let a: number;
  if (s <= DOOR_H) {
    x = DOOR.planeX;
    y = DOOR.bottom + s;
    a = 0;
  } else if (s <= DOOR_H + (Math.PI / 2) * R) {
    const t = (s - DOOR_H) / R;
    x = DOOR.planeX + R - R * Math.cos(t);
    y = DOOR.top + R * Math.sin(t);
    a = t;
  } else {
    const d = s - DOOR_H - (Math.PI / 2) * R;
    x = DOOR.planeX + R + d;
    y = DOOR.top + R;
    a = Math.PI / 2;
  }
  obj.position.set(x, y, 0);
  obj.rotation.set(0, 0, -a);
}

type Props = {
  state: RefObject<TruckState>;
  /** Render the cargo bay interior (liner, floor, light). Skip it when the door never opens. */
  interior?: boolean;
  castShadow?: boolean;
  children?: ReactNode;
};

export function Truck({ state, interior = false, castShadow = true, children }: Props) {
  const m = useMemo(() => createTruckMaterials(), []);

  const geo = useMemo(() => {
    const tire = tireGeometry();
    const rim = rimGeometry();
    const rimHoles = rimHolesGeometry();
    const cabin = cabinGeometry();
    const hood = hoodCenterGeometry();
    const fender = fenderGeometry();
    const grilleRing = grilleRingGeometry();
    const grilleBars = merge(
      Array.from({ length: 6 }, (_, i) => box(0.03, 0.028, 1.02, 0, -0.2 + i * 0.08, 0)),
    );
    // Chassis: frame rails, cross members, axle housings and springs, merged into one mesh.
    const chassis = merge([
      box(10.25, 0.26, 0.09, 0.45 + 10.25 / 2, 0.84, 0.45),
      box(10.25, 0.26, 0.09, 0.45 + 10.25 / 2, 0.84, -0.45),
      ...Array.from({ length: 19 }, (_, i) => box(0.08, 0.11, 2.42, 0.32 + i * 0.4, 0.995, 0)),
      box(0.16, 0.16, 1.9, AXLE.rear, AXLE.height, 0),
      box(0.12, 0.12, 1.7, AXLE.front, AXLE.height + 0.04, 0),
      box(1.4, 0.09, 0.12, AXLE.rear, 0.7, 0.45),
      box(1.4, 0.09, 0.12, AXLE.rear, 0.7, -0.45),
      box(0.9, 0.08, 0.1, AXLE.front, 0.74, 0.45),
      box(0.9, 0.08, 0.1, AXLE.front, 0.74, -0.45),
    ]);
    const diff = new THREE.SphereGeometry(0.22, 20, 14);
    diff.translate(AXLE.rear, AXLE.height, 0);

    // Box exterior: walls, roof, front wall. Seams are hidden by aluminum rails.
    const boxShell = merge([
      box(BOX.length - 0.08, BOX.roofY - BOX.floorY - 0.06, BOX.wall, BOX.length / 2, (BOX.roofY + BOX.floorY - 0.06) / 2, BOX.width / 2 - BOX.wall / 2),
      box(BOX.length - 0.08, BOX.roofY - BOX.floorY - 0.06, BOX.wall, BOX.length / 2, (BOX.roofY + BOX.floorY - 0.06) / 2, -(BOX.width / 2 - BOX.wall / 2)),
      box(BOX.length, 0.06, BOX.width, BOX.length / 2, BOX.roofY - 0.03, 0),
      box(0.06, BOX.roofY - BOX.floorY, BOX.width, BOX.length - 0.03, (BOX.roofY + BOX.floorY) / 2, 0),
    ]);
    const boxRails = merge([
      box(BOX.length, 0.11, 0.07, BOX.length / 2, BOX.roofY - 0.045, BOX.width / 2),
      box(BOX.length, 0.11, 0.07, BOX.length / 2, BOX.roofY - 0.045, -BOX.width / 2),
      box(0.08, 0.11, BOX.width + 0.06, BOX.length - 0.02, BOX.roofY - 0.045, 0),
      box(0.08, BOX.roofY - BOX.floorY + 0.12, 0.08, BOX.length - 0.02, (BOX.roofY + BOX.floorY - 0.12) / 2, BOX.width / 2),
      box(0.08, BOX.roofY - BOX.floorY + 0.12, 0.08, BOX.length - 0.02, (BOX.roofY + BOX.floorY - 0.12) / 2, -BOX.width / 2),
      // Bottom side rails and the deck edge
      box(BOX.length, 0.17, 0.07, BOX.length / 2, BOX.floorY - 0.07, BOX.width / 2),
      box(BOX.length, 0.17, 0.07, BOX.length / 2, BOX.floorY - 0.07, -BOX.width / 2),
    ]);
    const deck = box(BOX.length, 0.1, BOX.width - 0.1, BOX.length / 2, BOX.floorY - 0.05, 0);

    // Rear frame: corner posts, header, sill.
    const rearFrame = merge([
      box(0.1, BOX.roofY - BOX.floorY + 0.14, 0.15, 0.02, (BOX.roofY + BOX.floorY - 0.14) / 2, DOOR.halfWidth + 0.075),
      box(0.1, BOX.roofY - BOX.floorY + 0.14, 0.15, 0.02, (BOX.roofY + BOX.floorY - 0.14) / 2, -(DOOR.halfWidth + 0.075)),
      box(0.1, BOX.roofY - DOOR.top, BOX.width + 0.02, 0.02, (BOX.roofY + DOOR.top) / 2, 0),
    ]);
    const sill = box(0.12, 0.16, BOX.width + 0.02, 0.01, BOX.floorY - 0.08, 0);

    const slat = rbox(0.028, SLAT_H - 0.007, DOOR.halfWidth * 2, 0.008, 2);
    const slatFace = new THREE.PlaneGeometry(DOOR.halfWidth * 2 - 0.004, SLAT_H - 0.009);
    slatFace.rotateY(-Math.PI / 2);

    return {
      tire,
      rim,
      rimHoles,
      cabin,
      hood,
      fender,
      grilleRing,
      grilleBars,
      chassis,
      diff,
      boxShell,
      boxRails,
      deck,
      rearFrame,
      sill,
      slat,
      slatFace,
      headlight: rbox(0.05, 0.17, 0.34, 0.02),
      bezel: rbox(0.04, 0.21, 0.4, 0.03),
      turn: rbox(0.05, 0.07, 0.34, 0.02),
      bumper: rbox(0.22, 0.34, 2.42, 0.06, 4),
      visor: rbox(0.3, 0.04, 2.1, 0.015),
      marker: rbox(0.06, 0.04, 0.09, 0.012),
      sideMarker: rbox(0.12, 0.05, 0.02, 0.01),
      idLamp: rbox(0.02, 0.05, 0.11, 0.008),
      tail: rbox(0.045, 0.11, 0.26, 0.02),
      tailAmber: rbox(0.045, 0.11, 0.18, 0.02),
      tailWhite: rbox(0.045, 0.11, 0.08, 0.02),
      windshield: rbox(0.014, 0.74, 0.98, 0.01, 2),
      sideWindow: (() => {
        const s = new THREE.Shape();
        s.moveTo(0.42, 2.02);
        s.lineTo(1.43, 2.02);
        s.lineTo(1.2, 2.63);
        s.lineTo(0.42, 2.63);
        s.lineTo(0.42, 2.02);
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
        return g;
      })(),
      mirrorHead: rbox(0.08, 0.5, 0.17, 0.03),
      mirrorFace: new THREE.PlaneGeometry(0.15, 0.44),
      rod: new THREE.CylinderGeometry(0.014, 0.014, 1, 8).rotateZ(Math.PI / 2),
      tank: new THREE.CylinderGeometry(0.3, 0.3, 0.95, 32).rotateZ(Math.PI / 2),
      strap: new THREE.CylinderGeometry(0.305, 0.305, 0.05, 32).rotateZ(Math.PI / 2),
      step: rbox(0.36, 0.035, 0.24, 0.01),
      toolbox: rbox(0.72, 0.4, 0.38, 0.04),
      mudflap: box(0.02, 0.6, 0.62),
      handle: rbox(0.14, 0.035, 0.025, 0.012),
      doorHandle: rbox(0.03, 0.05, 0.22, 0.015),
      decal: new THREE.PlaneGeometry(7.62, 2.52),
      tape: new THREE.PlaneGeometry(BOX.length - 0.2, 0.05),
      rearTape: new THREE.PlaneGeometry(BOX.width - 0.1, 0.05),
      gateSection: rbox(GATE.sectionDepth, GATE.thickness, GATE.width, 0.015, 2),
      gateTread: new THREE.PlaneGeometry(GATE.sectionDepth - 0.02, GATE.width - 0.02).rotateX(-Math.PI / 2),
      armSleeve: box(1, 0.1, 0.08),
      armRod: new THREE.CylinderGeometry(0.03, 0.03, 1, 12).rotateZ(Math.PI / 2),
      // Interior
      liner: box(BOX.length - 0.16, BOX.roofY - BOX.floorY - 0.1, 0.02),
      linerFront: box(0.02, BOX.roofY - BOX.floorY - 0.1, BOX.width - 0.12),
      ceiling: box(BOX.length - 0.16, 0.02, BOX.width - 0.12),
      floor: new THREE.PlaneGeometry(BOX.length - 0.12, BOX.width - 0.12).rotateX(-Math.PI / 2),
      etrack: new THREE.PlaneGeometry(BOX.length - 0.4, 0.13),
      lightStrip: box(6.2, 0.016, 0.1),
    };
  }, []);

  const [tex, setTex] = useState<{
    liveryR: THREE.Texture;
    liveryL: THREE.Texture;
    rear: THREE.Texture;
  } | null>(null);

  const staticTex = useMemo(() => {
    const tape = createDotTapeTexture();
    tape.repeat.set((BOX.length - 0.2) / 0.6, 1);
    const rearTape = createDotTapeTexture();
    rearTape.repeat.set((BOX.width - 0.1) / 0.6, 1);
    const tread = createTreadTexture();
    tread.repeat.set(3, 8);
    const wood = createWoodTexture();
    wood.repeat.set(3, 1);
    const etrack = createEtrackTexture();
    etrack.repeat.set((BOX.length - 0.4) / 0.5, 1);
    return { tape, rearTape, tread, wood, etrack };
  }, []);

  useEffect(() => {
    let alive = true;
    ensureDisplayFont().then((family) => {
      if (!alive) return;
      setTex({
        liveryR: createLiveryTexture(family, true),
        liveryL: createLiveryTexture(family, false),
        rear: createRearDoorTexture(family),
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(
    () => () => {
      tex?.liveryR.dispose();
      tex?.liveryL.dispose();
      tex?.rear.dispose();
    },
    [tex],
  );

  // Per slat materials so each slat shows its slice of the rear door artwork.
  const slatMats = useMemo(() => {
    return Array.from({ length: DOOR.slats }, (_, i) => {
      const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.42, metalness: 0.05 });
      if (tex) {
        const t = tex.rear.clone();
        t.needsUpdate = true;
        t.repeat.set(1, 1 / DOOR.slats);
        t.offset.set(0, i / DOOR.slats);
        mat.map = t;
      } else {
        mat.color.set(PALETTE.slatWhite);
      }
      return mat;
    });
  }, [tex]);

  useEffect(
    () => () =>
      slatMats.forEach((mat) => {
        mat.map?.dispose();
        mat.dispose();
      }),
    [slatMats],
  );

  const liveryMat = useMemo(() => {
    if (!tex) return null;
    const make = (map: THREE.Texture) =>
      new THREE.MeshPhysicalMaterial({
        map,
        transparent: true,
        roughness: 0.38,
        clearcoat: 0.6,
        clearcoatRoughness: 0.18,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    return { right: make(tex.liveryR), left: make(tex.liveryL) };
  }, [tex]);

  const texMats = useMemo(
    () => ({
      tape: new THREE.MeshStandardMaterial({ map: staticTex.tape, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }),
      rearTape: new THREE.MeshStandardMaterial({ map: staticTex.rearTape, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 }),
      tread: new THREE.MeshStandardMaterial({ map: staticTex.tread, metalness: 0.65, roughness: 0.38 }),
      wood: new THREE.MeshStandardMaterial({ map: staticTex.wood, roughness: 0.75 }),
      etrack: new THREE.MeshStandardMaterial({ map: staticTex.etrack, metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }),
    }),
    [staticTex],
  );

  // Refs for animated parts.
  const wheels = useRef<THREE.Group[]>([]);
  const slats = useRef<THREE.Group[]>([]);
  const cab = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const gate = useRef<THREE.Group>(null);
  const flip = useRef<THREE.Group>(null);
  const arms = useRef<THREE.Object3D[]>([]);
  const rods = useRef<THREE.Object3D[]>([]);
  const interiorLight = useRef<THREE.PointLight>(null);

  useFrame(() => {
    const s = state.current;
    if (!s) return;
    for (const w of wheels.current) if (w) w.rotation.z = -s.wheelSpin;
    if (cab.current) cab.current.position.y = s.bobCab;
    if (body.current) {
      body.current.position.y = s.bobBox;
      body.current.rotation.x = s.roll;
    }
    slats.current.forEach((g, i) => g && placeSlat(g, i, s.door));

    const g = s.gate;
    if (gate.current) {
      gate.current.position.set(g.x, g.y, 0);
      gate.current.rotation.set(0, 0, g.tilt);
    }
    if (flip.current) flip.current.rotation.z = -Math.PI * g.fold;
    const px = 0.42;
    const py = 0.8;
    const ex = g.x - 0.14;
    const ey = g.y - 0.045;
    const len = Math.hypot(ex - px, ey - py);
    const ux = (ex - px) / len;
    const uy = (ey - py) / len;
    const sleeve = Math.min(0.42, len);
    for (const side of [0, 1]) {
      const z = side === 0 ? 0.92 : -0.92;
      const a = arms.current[side];
      const r = rods.current[side];
      if (a) setBetween(a, px, py, px + ux * sleeve, py + uy * sleeve, z);
      if (r) setBetween(r, px + ux * sleeve * 0.85, py + uy * sleeve * 0.85, ex, ey, z);
    }

    m.headlight.emissiveIntensity = 0.15 + s.headlights * 1.6;
    m.hazard.emissiveIntensity = 0.25 + s.hazard * 3.2;
    m.redLamp.emissiveIntensity = 0.45 + s.brake * 2.2;
    m.strip.emissiveIntensity = s.interior * 2.6;
    if (interiorLight.current) interiorLight.current.intensity = s.interior * 9;
  });

  const cs = castShadow;
  const wheelDefs = useMemo(
    () => [
      { x: AXLE.front, z: FENDER_Z, dual: false },
      { x: AXLE.front, z: -FENDER_Z, dual: false },
      { x: AXLE.rear, z: 1.08, dual: true },
      { x: AXLE.rear, z: -1.08, dual: true },
    ],
    [],
  );

  return (
    <group>
      {/* Chassis and wheels: unsprung, never bob. */}
      <mesh geometry={geo.chassis} material={m.frame} castShadow={cs} />
      <mesh geometry={geo.diff} material={m.frame} castShadow={cs} />
      {wheelDefs.map((w, wi) => {
        const side = w.z > 0 ? 1 : -1;
        const tires = w.dual ? [0, -0.3 * side] : [0];
        return tires.map((dz, ti) => (
          <group
            key={`${wi}-${ti}`}
            position={[w.x, AXLE.height, w.z + dz]}
            ref={(el) => {
              if (el) wheels.current[wi * 2 + ti] = el;
            }}
          >
            <mesh geometry={geo.tire} material={m.rubber} castShadow={cs} />
            <group rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
              <mesh geometry={geo.rim} material={m.rim} />
              <mesh geometry={geo.rimHoles} material={m.rimDark} />
            </group>
          </group>
        ));
      })}
      {/* Mud flaps */}
      <mesh geometry={geo.mudflap} material={m.trim} position={[AXLE.rear - 0.68, 0.52, 0.93]} castShadow={cs} />
      <mesh geometry={geo.mudflap} material={m.trim} position={[AXLE.rear - 0.68, 0.52, -0.93]} castShadow={cs} />

      {/* Liftgate: arms, rods and the folding platform. */}
      {[0, 1].map((i) => (
        <group key={`arm-${i}`}>
          <mesh
            geometry={geo.armSleeve}
            material={m.frame}
            ref={(el) => {
              if (el) arms.current[i] = el;
            }}
            castShadow={cs}
          />
          <mesh
            geometry={geo.armRod}
            material={m.chrome}
            ref={(el) => {
              if (el) rods.current[i] = el;
            }}
          />
        </group>
      ))}
      <group ref={gate}>
        <mesh geometry={geo.gateSection} material={m.aluminum} position={[-GATE.sectionDepth / 2, 0, 0]} castShadow={cs} receiveShadow />
        <mesh geometry={geo.gateTread} material={texMats.tread} position={[-GATE.sectionDepth / 2, GATE.thickness / 2 + 0.001, 0]} receiveShadow />
        <group ref={flip} position={[-GATE.sectionDepth, GATE.thickness / 2, 0]}>
          <mesh geometry={geo.gateSection} material={m.aluminum} position={[-GATE.sectionDepth / 2, -GATE.thickness / 2, 0]} castShadow={cs} receiveShadow />
          <mesh geometry={geo.gateTread} material={texMats.tread} position={[-GATE.sectionDepth / 2, 0.001, 0]} receiveShadow />
          <mesh geometry={geo.rearTape} material={texMats.rearTape} position={[-GATE.sectionDepth - 0.002, -GATE.thickness / 2, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[0.9, 0.8, 1]} />
        </group>
      </group>

      {/* Sprung body: box and cab bob slightly out of phase. */}
      <group ref={body}>
        <mesh geometry={geo.deck} material={m.frame} castShadow={cs} receiveShadow />
        <mesh geometry={geo.boxShell} material={m.boxWhite} castShadow={cs} receiveShadow />
        <mesh geometry={geo.boxRails} material={m.aluminum} castShadow={cs} />
        <mesh geometry={geo.rearFrame} material={m.steel} castShadow={cs} />
        <mesh geometry={geo.sill} material={m.aluminum} castShadow={cs} />

        {liveryMat && (
          <>
            <mesh geometry={geo.decal} material={liveryMat.right} position={[BOX.length / 2, (BOX.floorY + BOX.roofY) / 2 + 0.03, BOX.width / 2 + 0.002]} />
            <mesh geometry={geo.decal} material={liveryMat.left} position={[BOX.length / 2, (BOX.floorY + BOX.roofY) / 2 + 0.03, -BOX.width / 2 - 0.002]} rotation={[0, Math.PI, 0]} />
          </>
        )}
        <mesh geometry={geo.tape} material={texMats.tape} position={[BOX.length / 2, BOX.floorY - 0.1, BOX.width / 2 + 0.036]} />
        <mesh geometry={geo.tape} material={texMats.tape} position={[BOX.length / 2, BOX.floorY - 0.1, -BOX.width / 2 - 0.036]} rotation={[0, Math.PI, 0]} />
        <mesh geometry={geo.rearTape} material={texMats.rearTape} position={[-0.051, BOX.floorY - 0.09, 0]} rotation={[0, -Math.PI / 2, 0]} />

        {/* Side markers: amber front and middle, red at the rear. */}
        {[1, -1].map((side) => (
          <group key={`markers-${side}`}>
            <mesh geometry={geo.sideMarker} material={m.hazard} position={[BOX.length - 0.35, BOX.floorY - 0.06, side * (BOX.width / 2 + 0.042)]} />
            <mesh geometry={geo.sideMarker} material={m.hazard} position={[BOX.length / 2, BOX.floorY - 0.06, side * (BOX.width / 2 + 0.042)]} />
            <mesh geometry={geo.sideMarker} material={m.redLamp} position={[0.3, BOX.floorY - 0.06, side * (BOX.width / 2 + 0.042)]} />
            <mesh geometry={geo.marker} material={m.amber} position={[BOX.length + 0.02, BOX.roofY - 0.05, side * 1.12]} />
          </group>
        ))}
        {/* Rear identification and clearance lamps on the header. */}
        {[-0.18, 0, 0.18, -1.12, 1.12].map((z) => (
          <mesh key={`id-${z}`} geometry={geo.idLamp} material={m.redLamp} position={[-0.035, BOX.roofY - 0.13, z]} />
        ))}
        {/* Tail light clusters under the sill. */}
        {[1, -1].map((side) => (
          <group key={`tail-${side}`} position={[-0.02, BOX.floorY - 0.26, 0]}>
            <mesh geometry={geo.tail} material={m.redLamp} position={[0, 0, side * 1.1]} />
            <mesh geometry={geo.tailAmber} material={m.hazard} position={[0, 0, side * 0.87]} />
            <mesh geometry={geo.tailWhite} material={m.reverse} position={[0, 0, side * 0.73]} />
          </group>
        ))}

        {/* Roll-up rear door. */}
        {Array.from({ length: DOOR.slats }, (_, i) => (
          <group
            key={`slat-${i}`}
            ref={(el) => {
              if (el) slats.current[i] = el;
            }}
          >
            <mesh geometry={geo.slat} material={m.slat} castShadow={cs} />
            <mesh geometry={geo.slatFace} material={slatMats[i]} position={[-0.0152, 0, 0]} />
            {i === 0 && <mesh geometry={geo.doorHandle} material={m.chrome} position={[-0.035, -0.02, 0]} />}
          </group>
        ))}

        {interior && (
          <group>
            <mesh geometry={geo.liner} material={m.liner} position={[BOX.length / 2, (BOX.floorY + BOX.roofY) / 2, BOX.width / 2 - BOX.wall - 0.012]} receiveShadow />
            <mesh geometry={geo.liner} material={m.liner} position={[BOX.length / 2, (BOX.floorY + BOX.roofY) / 2, -(BOX.width / 2 - BOX.wall - 0.012)]} receiveShadow />
            <mesh geometry={geo.linerFront} material={m.liner} position={[BOX.length - 0.08, (BOX.floorY + BOX.roofY) / 2, 0]} />
            <mesh geometry={geo.ceiling} material={m.ceiling} position={[BOX.length / 2, BOX.roofY - 0.075, 0]} />
            <mesh geometry={geo.floor} material={texMats.wood} position={[BOX.length / 2, BOX.floorY + 0.002, 0]} receiveShadow />
            {[1.95, 2.9].map((y) =>
              [1, -1].map((side) => (
                <mesh
                  key={`et-${y}-${side}`}
                  geometry={geo.etrack}
                  material={texMats.etrack}
                  position={[BOX.length / 2, y, side * (BOX.width / 2 - BOX.wall - 0.025)]}
                  rotation={[0, side > 0 ? Math.PI : 0, 0]}
                />
              )),
            )}
            <mesh geometry={geo.lightStrip} material={m.strip} position={[BOX.length / 2, BOX.roofY - 0.09, 0]} />
            <pointLight ref={interiorLight} position={[1.7, 3.45, 0]} color="#ffe9c7" intensity={0} distance={9} decay={1.5} />
          </group>
        )}
        {children}
      </group>

      {/* Cab */}
      <group ref={cab} position={[CAB.back, 0, 0]}>
        <mesh geometry={geo.cabin} material={m.paint} castShadow={cs} receiveShadow />
        <mesh geometry={geo.hood} material={m.paint} castShadow={cs} receiveShadow />
        <mesh geometry={geo.fender} material={m.paint} position={[0, 0, FENDER_Z]} castShadow={cs} receiveShadow />
        <mesh geometry={geo.fender} material={m.paint} position={[0, 0, -FENDER_Z]} castShadow={cs} receiveShadow />

        {/* Grille */}
        <group position={[2.745, 1.29, 0]}>
          <mesh geometry={geo.grilleRing} material={m.chrome} />
          <mesh material={m.trim}>
            <boxGeometry args={[0.02, 0.5, 1.06]} />
          </mesh>
          <mesh geometry={geo.grilleBars} material={m.chrome} position={[0.012, 0, 0]} />
        </group>

        {/* Headlights and turn signals on the fender fronts */}
        {[1, -1].map((side) => (
          <group key={`hl-${side}`} position={[2.748, 0, side * FENDER_Z]}>
            <mesh geometry={geo.bezel} material={m.chrome} position={[-0.004, 1.37, 0]} />
            <mesh geometry={geo.headlight} material={m.headlight} position={[0.012, 1.37, 0]} />
            <mesh geometry={geo.turn} material={m.amber} position={[0.0, 1.17, 0]} />
          </group>
        ))}
        <mesh geometry={geo.bumper} material={m.chrome} position={[2.86, 0.63, 0]} castShadow={cs} />

        {/* Glass */}
        {[0.51, -0.51].map((z) => (
          <mesh key={`ws-${z}`} geometry={geo.windshield} material={m.glass} position={[1.422, 2.374, z]} rotation={[0, 0, 0.3617]} />
        ))}
        <mesh material={m.trim} position={[1.424, 2.374, 0]} rotation={[0, 0, 0.3617]}>
          <boxGeometry args={[0.016, 0.76, 0.05]} />
        </mesh>
        <mesh geometry={geo.sideWindow} material={m.glass} position={[0, 0, CAB.width / 2 - 0.004]} />
        <mesh geometry={geo.sideWindow} material={m.glass} position={[0, 0, -CAB.width / 2 - 0.008]} />
        <mesh geometry={geo.visor} material={m.trim} position={[1.32, 2.84, 0]} rotation={[0, 0, 0.18]} />
        {[-0.5, -0.25, 0, 0.25, 0.5].map((z) => (
          <mesh key={`rm-${z}`} geometry={geo.marker} material={m.amber} position={[1.08, 2.84, z]} />
        ))}

        {/* Door handles */}
        {[1, -1].map((side) => (
          <mesh key={`dh-${side}`} geometry={geo.handle} material={m.chrome} position={[0.55, 1.8, side * (CAB.width / 2 + 0.005)]} />
        ))}

        {/* Mirrors */}
        {[1, -1].map((side) => (
          <group key={`mir-${side}`}>
            <mesh geometry={geo.rod} material={m.trim} position={[1.36, 2.36, side * 1.3]} rotation={[0, Math.PI / 2, 0]} scale={[0.34, 1, 1]} />
            <mesh geometry={geo.rod} material={m.trim} position={[1.36, 1.88, side * 1.3]} rotation={[0, Math.PI / 2, 0]} scale={[0.34, 1, 1]} />
            <mesh geometry={geo.mirrorHead} material={m.trim} position={[1.38, 2.12, side * 1.48]} castShadow={cs} />
            <mesh geometry={geo.mirrorFace} material={m.mirrorGlass} position={[1.336, 2.12, side * 1.48]} rotation={[0, -Math.PI / 2, 0]} />
          </group>
        ))}

        {/* Fuel tank and steps on the driver side, tool box on the passenger side */}
        <mesh geometry={geo.tank} material={m.aluminum} position={[0.55, 0.64, -0.86]} castShadow={cs} />
        {[0.2, 0.9].map((x) => (
          <mesh key={`strap-${x}`} geometry={geo.strap} material={m.frame} position={[x, 0.64, -0.86]} scale={[0.3, 1, 1]} />
        ))}
        <mesh geometry={geo.step} material={m.trim} position={[1.18, 0.5, -1.0]} />
        <mesh geometry={geo.step} material={m.trim} position={[1.18, 0.82, -1.0]} />
        <mesh geometry={geo.toolbox} material={m.aluminum} position={[0.55, 0.64, 0.84]} castShadow={cs} />
        <mesh geometry={geo.step} material={m.trim} position={[1.18, 0.5, 1.0]} />
      </group>
    </group>
  );
}

export const HOOD_W = HOOD_CENTER_W;
