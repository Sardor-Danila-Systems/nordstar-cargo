"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { ArrowRightIcon, PhoneIcon } from "@phosphor-icons/react";
import { scrollToId, useLenis } from "@/components/site/SmoothScroll";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/site";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Lightship's product conversion finale: a narrow scenic aperture opens to the full frame
 * while a monumental invitation settles over it. Two paths: talk to dispatch, or request a quote.
 */
export function Finale() {
  const lenis = useLenis();
  const scope = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  // Load and play only while the finale is on screen; reduced motion keeps the poster.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !reduced) v.play().catch(() => {});
        else v.pause();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: scope.current, start: "top top", end: "bottom bottom", scrub: true },
        });
        tl.fromTo(
          "[data-aperture]",
          { clipPath: "inset(24% 30% 24% 30% round 12px)" },
          { clipPath: "inset(0% 0% 0% 0% round 12px)", ease: "power2.inOut", duration: 1 },
          0,
        )
          .fromTo("[data-aperture-img]", { scale: 1.35 }, { scale: 1, ease: "power2.out", duration: 1 }, 0)
          .fromTo("[data-finale-line]", { yPercent: 110 }, { yPercent: 0, stagger: 0.08, ease: "power3.out", duration: 0.35 }, 0.55)
          .fromTo("[data-finale-actions]", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, ease: "power3.out", duration: 0.3 }, 0.7);
      });
      return () => mm.revert();
    },
    { scope },
  );

  return (
    <section ref={scope} aria-labelledby="finale-title" className="relative h-[190svh] motion-reduce:h-auto">
      <div className="sticky top-0 h-[100svh] p-2 motion-reduce:relative">
        <div data-aperture className="relative h-full overflow-hidden rounded-[12px] bg-navy">
          <div data-aperture-img className="absolute inset-0">
            {/* Tail of the hero shot (Mixkit #45488, Nordstar livery composited), warm evening grade. */}
            <video
              ref={video}
              aria-hidden
              muted
              loop
              playsInline
              preload="none"
              poster="/video/finale-poster.jpg"
              className="absolute inset-0 h-full w-full object-cover object-[55%_70%]"
            >
              <source src="/video/finale-1280.mp4" type="video/mp4" media="(max-width: 767px)" />
              <source src="/video/finale-1920-av1.mp4" type='video/mp4; codecs="av01.0.08M.10"' />
              <source src="/video/finale-1920.mp4" type="video/mp4" />
            </video>
          </div>
          <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-ink/55 via-ink/10 to-ink/45" />

          <div className="absolute inset-x-0 top-[12%] px-5 sm:px-10 lg:px-14">
            <h2 id="finale-title" className="display text-[clamp(3rem,8.4vw,8.4rem)] text-white">
              <span className="block overflow-hidden pb-[0.06em]">
                <span data-finale-line className="block">
                  Let&rsquo;s move
                </span>
              </span>
              <span className="block overflow-hidden pb-[0.06em]">
                <span data-finale-line className="block">
                  your freight.
                </span>
              </span>
            </h2>
          </div>

          <div data-finale-actions className="absolute inset-x-0 bottom-0 grid gap-2 p-3 sm:p-4 md:grid-cols-[2fr_3fr]">
            <a
              href={`tel:${PHONE_TEL}`}
              className="group/help flex min-h-[132px] flex-col justify-between rounded-[12px] bg-ink/45 p-5 text-white ring-1 ring-white/15 backdrop-blur-xl transition-colors hover:bg-ink/55 sm:p-6"
            >
              <span className="text-[14px] font-semibold">Talk to dispatch</span>
              <span className="flex items-end justify-between gap-4">
                <span className="text-[24px] tracking-[-0.01em] sm:text-[28px]">
                  <span className="tabular">{PHONE_DISPLAY}</span>
                </span>
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15 transition-transform duration-500 ease-out-expo group-hover/help:rotate-[-12deg]">
                  <PhoneIcon size={18} aria-hidden />
                </span>
              </span>
            </a>
            <a
              href="#quote"
              onClick={(e) => {
                e.preventDefault();
                scrollToId(lenis, "quote", -16);
              }}
              className="group/cta relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-[12px] bg-red p-5 text-white transition-colors sm:p-6"
            >
              <span
                aria-hidden
                className="absolute right-6 bottom-6 -z-0 size-11 scale-100 rounded-full bg-red-700 transition-transform duration-[800ms] ease-out-expo group-hover/cta:scale-[22]"
              />
              <span className="relative text-[14px] font-semibold">Ready to book</span>
              <span className="relative flex items-end justify-between gap-4">
                <span className="text-[24px] tracking-[-0.01em] sm:text-[28px]">Request a quote</span>
                <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-white text-red">
                  <span className="flex -translate-x-1/2 transition-transform duration-500 ease-out-expo group-hover/cta:translate-x-0">
                    <span className="grid size-11 place-items-center">
                      <ArrowRightIcon size={18} weight="bold" aria-hidden />
                    </span>
                    <span className="grid size-11 place-items-center">
                      <ArrowRightIcon size={18} weight="bold" aria-hidden />
                    </span>
                  </span>
                </span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
