"use client";

import { useEffect, useRef, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Hero background driven by scroll: a drone shot circling a truck as it rounds a highway overpass
 * (Mixkit #45488, Mixkit Stock Video Free License), with the trailer's green screen replaced by the
 * Nordstar livery, tracked in perspective frame by frame.
 *
 * While the pinned hero scrolls past, scroll progress maps to the video time, eased a little so
 * the truck glides instead of stepping. The files are H.264 with a keyframe every 12 frames and
 * no B-frames, which keeps seeking cheap in both directions.
 */
export function HeroVideo({ trigger }: { trigger: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    const el = trigger.current;
    if (!v || !el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Some mobile browsers only paint seeked frames after the video has played once.
    const prime = () => {
      v.play()
        .then(() => v.pause())
        .catch(() => {});
    };
    if (v.readyState >= 2) prime();
    else v.addEventListener("loadeddata", prime, { once: true });

    let target = 0;
    let current = 0;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        target = self.progress;
      },
    });

    const tick = () => {
      const d = v.duration;
      if (!d || Number.isNaN(d)) return;
      current += (target - current) * 0.18;
      const t = current * (d - 0.05);
      if (!v.seeking && Math.abs(v.currentTime - t) > 1 / 48) v.currentTime = t;
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      st.kill();
      v.removeEventListener("loadeddata", prime);
    };
  }, [trigger]);

  return (
    <video
      ref={ref}
      aria-hidden
      muted
      playsInline
      preload="auto"
      poster="/video/hero-poster.jpg"
      className="absolute inset-0 h-full w-full object-cover object-[40%_60%] md:object-[50%_60%]"
    >
      <source src="/video/hero-scrub-1280.mp4" type="video/mp4" media="(max-width: 767px)" />
      <source src="/video/hero-scrub-1920.mp4" type="video/mp4" />
    </video>
  );
}
