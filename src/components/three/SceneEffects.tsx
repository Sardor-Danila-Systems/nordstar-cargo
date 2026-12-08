"use client";

import { useMemo } from "react";
import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/** True on phones and small tablets: skip the heavier passes there. */
export function useLiteMode() {
  return useMemo(() => {
    if (typeof window === "undefined") return false;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 700;
    return coarse || small;
  }, []);
}

type Props = {
  ao?: boolean;
  aoRadius?: number;
  aoIntensity?: number;
  bloom?: number;
  vignette?: number;
};

/** Ambient occlusion, a touch of bloom on lamps, neutral tone mapping and SMAA. */
export function SceneEffects({ ao = true, aoRadius = 1.4, aoIntensity = 2.2, bloom = 0.32, vignette = 0.28 }: Props) {
  const lite = useLiteMode();
  const useAO = ao && !lite;
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {useAO ? (
        <N8AO halfRes aoRadius={aoRadius} distanceFalloff={1.2} intensity={aoIntensity} quality="medium" />
      ) : (
        <></>
      )}
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.2} intensity={bloom} />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.32} darkness={vignette} />
      <SMAA />
    </EffectComposer>
  );
}
