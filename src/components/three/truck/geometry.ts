import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CAB, WHEEL } from "./spec";

export function rbox(w: number, h: number, d: number, r = 0.02, seg = 3) {
  return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
}

export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

export function merge(parts: THREE.BufferGeometry[]) {
  const nonIndexed = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const merged = mergeGeometries(nonIndexed, false);
  nonIndexed.forEach((p) => p.dispose());
  parts.forEach((p) => p.dispose());
  if (!merged) throw new Error("merge failed");
  return merged;
}

function extrude(shape: THREE.Shape, width: number, bevel: number) {
  const depth = Math.max(0.01, width - bevel * 2);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 6,
    curveSegments: 32,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Cab body: cabin with raked windshield. Local x = 0 is the back of cab. */
export function cabinGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0.06, 1.04);
  s.lineTo(1.3, 1.04);
  s.lineTo(1.5, 1.22);
  s.lineTo(1.5, 1.98);
  s.lineTo(1.22, 2.72);
  s.quadraticCurveTo(1.18, 2.765, 1.08, 2.765);
  s.lineTo(0.16, 2.765);
  s.quadraticCurveTo(0.06, 2.765, 0.06, 2.665);
  s.lineTo(0.06, 1.04);
  return extrude(s, CAB.width, 0.06);
}

const FENDER_W = 0.48;
export const HOOD_CENTER_W = CAB.width - FENDER_W * 2;
export const FENDER_Z = HOOD_CENTER_W / 2 + FENDER_W / 2;

function hoodTop(s: THREE.Shape) {
  s.lineTo(1.44, 1.93);
  s.lineTo(1.62, 1.92);
  s.quadraticCurveTo(2.2, 1.86, 2.56, 1.72);
  s.quadraticCurveTo(2.68, 1.66, 2.69, 1.54);
  s.lineTo(2.7, 0.96);
}

export function hoodCenterGeometry() {
  const s = new THREE.Shape();
  s.moveTo(1.44, 0.96);
  hoodTop(s);
  s.lineTo(1.44, 0.96);
  return extrude(s, HOOD_CENTER_W, 0.04);
}

/** Fender with the front wheel arch cut out. Front axle is at local x = 1.90. */
export function fenderGeometry() {
  const cx = 1.9;
  const cy = 0.52;
  const r = 0.64;
  const yb = 0.96;
  const dx = Math.sqrt(r * r - (yb - cy) * (yb - cy));
  const a0 = Math.atan2(yb - cy, dx);
  const aBack = Math.acos((1.44 - cx) / r);
  const yBack = cy + r * Math.sin(aBack);
  const s = new THREE.Shape();
  s.moveTo(1.44, yBack);
  hoodTop(s);
  s.lineTo(cx + dx, yb);
  s.absarc(cx, cy, r, a0, aBack, false);
  return extrude(s, FENDER_W, 0.04);
}

/** Grille surround ring, facing +X. */
export function grilleRingGeometry(w = 1.16, h = 0.6, border = 0.055) {
  const rr = (x: number, y: number, ww: number, hh: number, r: number, path: THREE.Path) => {
    path.moveTo(x + r, y);
    path.lineTo(x + ww - r, y);
    path.quadraticCurveTo(x + ww, y, x + ww, y + r);
    path.lineTo(x + ww, y + hh - r);
    path.quadraticCurveTo(x + ww, y + hh, x + ww - r, y + hh);
    path.lineTo(x + r, y + hh);
    path.quadraticCurveTo(x, y + hh, x, y + hh - r);
    path.lineTo(x, y + r);
    path.quadraticCurveTo(x, y, x + r, y);
  };
  const outer = new THREE.Shape();
  rr(-w / 2, -h / 2, w, h, 0.07, outer);
  const hole = new THREE.Path();
  rr(-w / 2 + border, -h / 2 + border, w - border * 2, h - border * 2, 0.04, hole);
  outer.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(outer, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 12,
  });
  g.rotateY(Math.PI / 2);
  return g;
}

/** Tire made with a lathe so the shoulders are round. Axle runs along Z. */
export function tireGeometry() {
  const R = WHEEL.radius;
  const hw = WHEEL.width / 2;
  const pts = [
    new THREE.Vector2(0.285, -hw + 0.012),
    new THREE.Vector2(0.4, -hw),
    new THREE.Vector2(R - 0.035, -hw + 0.006),
    new THREE.Vector2(R - 0.008, -hw + 0.035),
    new THREE.Vector2(R, -hw + 0.07),
    new THREE.Vector2(R, hw - 0.07),
    new THREE.Vector2(R - 0.008, hw - 0.035),
    new THREE.Vector2(R - 0.035, hw - 0.006),
    new THREE.Vector2(0.4, hw),
    new THREE.Vector2(0.285, hw - 0.012),
  ];
  const g = new THREE.LatheGeometry(pts, 56);
  g.rotateX(Math.PI / 2);
  return g;
}

/** Steel disc wheel: dish, hub, lug nuts and hand holes, merged. Outer face toward +Z. */
export function rimGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  const disc = new THREE.CylinderGeometry(0.29, 0.29, 0.2, 40, 1);
  disc.rotateX(Math.PI / 2);
  parts.push(disc);
  const hub = new THREE.CylinderGeometry(0.115, 0.13, 0.07, 24);
  hub.rotateX(Math.PI / 2);
  hub.translate(0, 0, 0.125);
  parts.push(hub);
  const cap = new THREE.SphereGeometry(0.07, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  cap.rotateX(Math.PI / 2);
  cap.translate(0, 0, 0.155);
  parts.push(cap);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const nut = new THREE.CylinderGeometry(0.017, 0.017, 0.05, 6);
    nut.rotateX(Math.PI / 2);
    nut.translate(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0.115);
    parts.push(nut);
  }
  return merge(parts);
}

/** Dark hand holes on the wheel face, separate so they read when spinning. */
export function rimHolesGeometry() {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const hole = new THREE.CylinderGeometry(0.03, 0.03, 0.01, 14);
    hole.rotateX(Math.PI / 2);
    hole.scale(1.6, 1, 1);
    const m = new THREE.Matrix4().makeRotationZ(a);
    hole.applyMatrix4(new THREE.Matrix4().makeTranslation(0.225, 0, 0.101));
    hole.applyMatrix4(m);
    parts.push(hole);
  }
  return merge(parts);
}

/** Thin box spanning between two points in the XY plane, for arms and rods. */
export function setBetween(obj: THREE.Object3D, ax: number, ay: number, bx: number, by: number, z: number) {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  obj.position.set((ax + bx) / 2, (ay + by) / 2, z);
  obj.rotation.set(0, 0, Math.atan2(dy, dx));
  obj.scale.set(Math.max(len, 1e-3), 1, 1);
}
