"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { PlusIcon } from "@phosphor-icons/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const REASONS = [
  {
    title: "Professional and experienced",
    body: "Drivers who know box-truck freight: appointment windows, tight streets, liftgate stops and clean paperwork at delivery.",
  },
  {
    title: "Nationwide transportation",
    body: "Local runs, regional lanes and cross-country loads anywhere in the lower 48.",
  },
  {
    title: "Flexible and dependable",
    body: "We plan around your pickup window and keep you updated until the freight is signed for.",
  },
  {
    title: "Business-to-business focus",
    body: "We work with shippers, warehouses, retailers and freight brokers. Rate confirmations and documents are handled the way you expect.",
  },
  {
    title: "Fully insured",
    body: "Cargo and liability coverage on every load. A certificate of insurance is available on request.",
  },
];

export function Why() {
  const [open, setOpen] = useState(0);
  const scope = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-why-frame]",
          { clipPath: "inset(14% 10% 14% 10% round 12px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 12px)",
            ease: "none",
            scrollTrigger: { trigger: "[data-why-frame]", start: "top 92%", end: "center 55%", scrub: true },
          },
        );
        gsap.fromTo(
          "[data-why-img]",
          { scale: 1.18 },
          {
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: "[data-why-frame]", start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <section id="why" ref={scope} aria-labelledby="why-title" className="px-2 pb-24 lg:pb-36">
      <div className="grid gap-12 px-3 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-14">
        <div className="lg:col-span-5">
          <div data-why-frame className="relative aspect-[4/5] overflow-hidden rounded-[12px] bg-porcelain">
            <div data-why-img className="absolute inset-0">
              <Image
                src="/photos/box-truck-white.jpg"
                alt="A white box truck parked beside a white warehouse wall"
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover object-[60%_50%]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 lg:pl-12">
          <h2 id="why-title" className="display text-[clamp(2.4rem,4.6vw,4.5rem)] text-ink">
            Why work with Nordstar
          </h2>
          <p className="mt-5 max-w-[46ch] text-[17px] leading-[1.5] text-steel">
            A carrier you can hand a load to and stop thinking about it. Here is what that means in practice.
          </p>

          <div className="mt-12 border-b border-rule">
            {REASONS.map((r, i) => {
              const isOpen = open === i;
              const panel = `why-panel-${i}`;
              return (
                <div key={r.title} className="border-t border-rule">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panel}
                      onClick={() => setOpen(isOpen ? -1 : i)}
                      className="group/acc flex w-full items-center justify-between gap-6 py-5 text-left text-[20px] leading-snug tracking-[-0.015em] text-ink sm:text-[24px]"
                    >
                      {r.title}
                      <span
                        aria-hidden
                        className={`grid size-10 shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-500 ease-out-expo ${
                          isOpen ? "rotate-45 bg-navy text-white" : "bg-porcelain text-ink group-hover/acc:bg-mist"
                        }`}
                      >
                        <PlusIcon size={18} />
                      </span>
                    </button>
                  </h3>
                  <div
                    id={panel}
                    role="region"
                    aria-label={r.title}
                    className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out-expo ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[56ch] pb-6 text-[17px] leading-[1.55] text-steel">{r.body}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
