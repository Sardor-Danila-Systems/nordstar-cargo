"use client";

import { useMemo } from "react";
import * as THREE from "three";

type SkyProps = {
  top?: string;
  mid?: string;
  horizon?: string;
  sunDirection?: [number, number, number];
  sunColor?: string;
  radius?: number;
};

/** Gradient sky dome with a soft sun glow. Matches the fog color at the horizon. */
export function Sky({
  top = "#7fb0e6",
  mid = "#bcd6f0",
  horizon = "#eee6d9",
  sunDirection = [0.55, 0.45, 0.4],
  sunColor = "#ffe8c4",
  radius = 700,
}: SkyProps) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uMid: { value: new THREE.Color(mid) },
          uHorizon: { value: new THREE.Color(horizon) },
          uSunDir: { value: new THREE.Vector3(...sunDirection).normalize() },
          uSunColor: { value: new THREE.Color(sunColor) },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          varying vec3 vWorld;
          void main() {
            vec3 d = normalize(vWorld - cameraPosition);
            float h = d.y;
            vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.16, h));
            col = mix(col, uTop, smoothstep(0.12, 0.62, h));
            col = mix(col, uHorizon * 0.97, smoothstep(0.0, -0.06, h));
            float s = max(dot(d, uSunDir), 0.0);
            col += uSunColor * (pow(s, 90.0) * 0.55 + pow(s, 8.0) * 0.12 + pow(s, 2.0) * 0.04);
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      }),
    [top, mid, horizon, sunDirection, sunColor],
  );

  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[radius, 48, 24]} />
    </mesh>
  );
}
