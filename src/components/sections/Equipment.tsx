"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Button } from "@/components/site/Button";
import { scrollToId, useLenis } from "@/components/site/SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

const UnloadScene = dynamic(() => import("@/components/three/UnloadScene"), { ssr: false });

const STEPS = [
  {
    title: "26 ft straight box truck",
    body: "A dry, enclosed box keeps freight clean, secure and out of the weather. Room for up to 12 standard pallets.",
    until: 0.28,
  },
  {
    title: "Hydraulic liftgate",
    body: "The platform folds out from under the truck and carries pallets between the bed and the ground. No dock or forklift needed on site.",
    until: 0.57,
  },
  {
    title: "Pallet jack on board",
    body: "Every truck carries its own pallet jack, so the driver can roll freight on and off the gate at any stop.",
    until: 0.86,
  },
  {
    title: "Well maintained, DOT compliant",
    body: "Trucks are inspected and serviced on a regular schedule and operated in line with DOT requirements.",
    until: 1.01,
  },
];

export function Equipment() {
  const lenis = useLenis();
  const section = useRef<HTMLElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only media query
      setReduced(true);
      progress.current = 1;
      setActive(STEPS.length - 1);
      return;
    }
    const el = section.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        progress.current = self.progress;
        if (fill.current) fill.current.style.transform = `scaleY(${self.progress.toFixed(4)})`;
        const idx = STEPS.findIndex((s) => self.progress < s.until);
        setActive((prev) => (prev === idx ? prev : Math.max(0, idx)));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <section
      id="equipment"
      ref={section}
      aria-labelledby="equipment-title"
      className={reduced ? "relative" : "relative h-[420svh] lg:h-[480svh]"}
    >
      <div className={reduced ? "p-2" : "sticky top-0 h-[100svh] p-2"}>
        <div className="grid h-full grid-rows-[minmax(0,1fr)_auto] gap-2 lg:grid-cols-12 lg:grid-rows-1">
          <div className="relative min-h-[46svh] overflow-hidden rounded-[12px] bg-[#eef1f5] lg:col-span-8">
            <UnloadScene progress={progress} />
            <p className="sr-only">
              Animation: a Nordstar box truck opens its roll-up door, unfolds the hydraulic liftgate, rolls a wrapped
              pallet out with a pallet jack, lowers it to the ground and sets it down.
            </p>
          </div>

          <div className="flex flex-col px-3 pt-4 pb-3 sm:px-6 lg:col-span-4 lg:px-8 lg:pt-[max(6rem,14svh)] lg:pb-8">
            <h2 id="equipment-title" className="display text-[clamp(2.2rem,3.6vw,3.6rem)] text-ink">
              No dock? No problem.
            </h2>
            <p className="mt-4 max-w-[38ch] text-[16px] leading-[1.5] text-steel lg:text-[17px]">
              Every Nordstar truck brings its own way down: a hydraulic liftgate and a pallet jack.
            </p>

            <ol className="relative mt-6 flex flex-col lg:mt-12" aria-label="Equipment">
              <span aria-hidden className="absolute top-1 bottom-1 left-0 hidden w-[2px] overflow-hidden rounded bg-rule lg:block">
                <span ref={fill} className="block h-full origin-top scale-y-0 bg-red" />
              </span>
              {STEPS.map((s, i) => {
                const on = reduced || i === active;
                return (
                  <li
                    key={s.title}
                    className={`lg:pl-6 ${i === active || reduced ? "" : "hidden lg:block"}`}
                    aria-current={i === active ? "step" : undefined}
                  >
                    <h3
                      className={`py-2 text-[20px] leading-tight tracking-[-0.02em] transition-colors duration-500 lg:text-[24px] ${
                        on ? "text-ink" : "text-ink/30"
                      }`}
                    >
                      {s.title}
                    </h3>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-700 ease-out-expo ${
                        on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <p className="overflow-hidden text-[15px] leading-[1.5] text-steel lg:text-[16px]">
                        <span className="block max-w-[40ch] pb-3">{s.body}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-auto hidden pt-8 lg:block">
              <Button variant="navy" href="#quote" onClick={(e) => { e.preventDefault(); scrollToId(lenis, "quote", -16); }}>
                Request a quote
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
