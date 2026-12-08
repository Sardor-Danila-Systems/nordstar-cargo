"use client";

import dynamic from "next/dynamic";

const HeroScene = dynamic(() => import("@/components/three/HeroScene"), { ssr: false });

export function HeroCanvas({ paused }: { paused: boolean }) {
  return <HeroScene paused={paused} />;
}
