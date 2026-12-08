import * as THREE from "three";
import { PALETTE } from "./spec";

export type TruckMaterials = ReturnType<typeof createTruckMaterials>;

export function createTruckMaterials() {
  const lamp = (color: string, emissive: string, intensity: number) =>
    new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: intensity,
      roughness: 0.25,
      metalness: 0.1,
    });

  return {
    paint: new THREE.MeshPhysicalMaterial({
      color: PALETTE.navyPaint,
      roughness: 0.3,
      metalness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    boxWhite: new THREE.MeshPhysicalMaterial({
      color: PALETTE.boxWhite,
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.6,
      clearcoatRoughness: 0.18,
    }),
    slat: new THREE.MeshStandardMaterial({ color: PALETTE.slatWhite, roughness: 0.45 }),
    aluminum: new THREE.MeshStandardMaterial({ color: PALETTE.aluminum, metalness: 0.85, roughness: 0.3 }),
    steel: new THREE.MeshStandardMaterial({ color: PALETTE.steel, metalness: 0.65, roughness: 0.42 }),
    chrome: new THREE.MeshStandardMaterial({ color: PALETTE.chrome, metalness: 1, roughness: 0.12, envMapIntensity: 1.4 }),
    trim: new THREE.MeshStandardMaterial({ color: PALETTE.trim, metalness: 0.15, roughness: 0.55 }),
    frame: new THREE.MeshStandardMaterial({ color: "#23272d", metalness: 0.45, roughness: 0.5 }),
    rubber: new THREE.MeshStandardMaterial({ color: PALETTE.rubber, roughness: 0.9 }),
    rim: new THREE.MeshStandardMaterial({ color: "#d7dbe0", metalness: 0.75, roughness: 0.28 }),
    rimDark: new THREE.MeshStandardMaterial({ color: "#2b3037", roughness: 0.6 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#1b2b40",
      roughness: 0.03,
      metalness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.8,
    }),
    mirrorGlass: new THREE.MeshStandardMaterial({ color: "#9fb1c4", metalness: 1, roughness: 0.05 }),
    headlight: new THREE.MeshPhysicalMaterial({
      color: "#e9eef4",
      emissive: "#fff3d6",
      emissiveIntensity: 0.6,
      roughness: 0.06,
      metalness: 0.1,
      clearcoat: 1,
    }),
    amber: lamp("#c9801c", PALETTE.amber, 0.35),
    hazard: lamp("#c9801c", PALETTE.amber, 0.3),
    redLamp: lamp("#8e1620", "#ff2a35", 0.45),
    reverse: lamp("#dfe3e8", "#ffffff", 0.05),
    liner: new THREE.MeshStandardMaterial({ color: PALETTE.liner, roughness: 0.85 }),
    ceiling: new THREE.MeshStandardMaterial({ color: "#eef0f2", roughness: 0.7 }),
    strip: new THREE.MeshStandardMaterial({
      color: "#f6f6f2",
      emissive: "#fff2d9",
      emissiveIntensity: 0,
      roughness: 0.4,
    }),
  };
}

export function disposeMaterials(m: Record<string, THREE.Material>) {
  Object.values(m).forEach((mat) => mat.dispose());
}
