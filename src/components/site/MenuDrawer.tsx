"use client";

/*
  Layered right drawer, adapted from React Bits "StaggeredMenu" (MIT + Commons Clause):
  colored pre-layers slide in one after another, then the panel, then the links rise
  in with a slight rotation. Rebuilt for Nordstar's palette, Lenis and keyboard use.
*/

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { PhoneIcon } from "@phosphor-icons/react";
import { NAV_LINKS, PHONE_DISPLAY, PHONE_TEL } from "@/lib/site";
import { scrollToId, useLenis } from "./SmoothScroll";
import { Logo } from "./Logo";

export function MenuDrawer() {
  const lenis = useLenis();
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const layers = useRef<HTMLDivElement[]>([]);
  const toggle = useRef<HTMLButtonElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const plusH = useRef<HTMLSpanElement>(null);
  const plusV = useRef<HTMLSpanElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set([...layers.current, panel.current], { xPercent: 100 });
      gsap.set(plusV.current, { rotate: 90 });
    }, root);
    return () => ctx.revert();
  }, []);

  const animate = useCallback((next: boolean) => {
    const p = panel.current;
    if (!p) return;
    tl.current?.kill();
    const items = p.querySelectorAll<HTMLElement>("[data-item]");
    const extras = p.querySelectorAll<HTMLElement>("[data-extra]");
    const t = gsap.timeline();
    if (next) {
      gsap.set(items, { yPercent: 140, rotate: 8 });
      gsap.set(extras, { opacity: 0, y: 16 });
      layers.current.forEach((l, i) => t.to(l, { xPercent: 0, duration: 0.5, ease: "power4.out" }, i * 0.07));
      t.to(p, { xPercent: 0, duration: 0.65, ease: "power4.out" }, layers.current.length * 0.07 + 0.02);
      t.to(items, { yPercent: 0, rotate: 0, duration: 0.9, ease: "power4.out", stagger: 0.08 }, 0.3);
      t.to(extras, { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.06 }, 0.5);
      t.to(plusH.current, { rotate: 45, duration: 0.5, ease: "power4.out" }, 0);
      t.to(plusV.current, { rotate: -45, duration: 0.5, ease: "power4.out" }, 0);
      t.to(label.current, { yPercent: -50, duration: 0.5, ease: "power4.out" }, 0);
    } else {
      t.to([p, ...[...layers.current].reverse()], { xPercent: 100, duration: 0.32, ease: "power3.in", stagger: 0.04 });
      t.to(plusH.current, { rotate: 0, duration: 0.35, ease: "power3.inOut" }, 0);
      t.to(plusV.current, { rotate: 90, duration: 0.35, ease: "power3.inOut" }, 0);
      t.to(label.current, { yPercent: 0, duration: 0.4, ease: "power3.inOut" }, 0);
    }
    tl.current = t;
  }, []);

  const setMenu = useCallback(
    (next: boolean) => {
      if (openRef.current === next) return;
      openRef.current = next;
      setOpen(next);
      animate(next);
      document.documentElement.style.overflow = next && !lenis ? "hidden" : "";
      if (next) {
        lenis?.stop();
        window.setTimeout(() => panel.current?.querySelector<HTMLElement>("a")?.focus(), 380);
      } else {
        lenis?.start();
        toggle.current?.focus();
      }
    },
    [animate, lenis],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setMenu]);

  const go = (id: string) => {
    setMenu(false);
    window.setTimeout(() => scrollToId(lenis, id, -16), 260);
  };

  return (
    <div ref={root}>
      <button
        ref={toggle}
        type="button"
        onClick={() => setMenu(!openRef.current)}
        aria-expanded={open}
        aria-controls="site-menu"
        className="relative z-[70] inline-flex h-11 items-center gap-2.5 rounded-full bg-white/80 pr-4 pl-4 text-[15px] font-medium text-ink ring-1 ring-ink/10 backdrop-blur-xl"
      >
        <span className="relative block h-[1.25em] overflow-hidden">
          <span ref={label} className="flex flex-col leading-[1.25em]">
            <span>Menu</span>
            <span aria-hidden>Close</span>
          </span>
        </span>
        <span aria-hidden className="relative grid size-3.5 place-items-center">
          <span ref={plusH} className="absolute h-[1.5px] w-3.5 rounded bg-current" />
          <span ref={plusV} className="absolute h-[1.5px] w-3.5 rounded bg-current" />
        </span>
      </button>

      <div
        id="site-menu"
        className={`fixed inset-0 z-[60] ${open ? "pointer-events-auto" : "pointer-events-none"}`}
        aria-hidden={!open}
        onClick={(e) => {
          if (e.target === e.currentTarget) setMenu(false);
        }}
      >
        {["bg-red", "bg-navy"].map((c, i) => (
          <div
            key={c}
            ref={(el) => {
              if (el) layers.current[i] = el;
            }}
            className={`absolute top-0 right-0 h-full w-full max-w-[460px] ${c}`}
          />
        ))}
        <div
          ref={panel}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="absolute top-0 right-0 flex h-full w-full max-w-[460px] flex-col bg-canvas px-7 pt-24 pb-8"
          data-lenis-prevent
        >
          <nav aria-label="Menu">
            <ul className="flex flex-col gap-1">
              {[...NAV_LINKS, { label: "Request a quote", id: "quote" }].map((l) => (
                <li key={l.label} className="overflow-hidden">
                  <a
                    data-item
                    href={`#${l.id}`}
                    tabIndex={open ? 0 : -1}
                    onClick={(e) => {
                      e.preventDefault();
                      go(l.id);
                    }}
                    className="display block py-1 text-[clamp(2.3rem,9vw,3.2rem)] text-ink transition-colors hover:text-red"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto flex flex-col gap-4">
            <a
              data-extra
              href={`tel:${PHONE_TEL}`}
              tabIndex={open ? 0 : -1}
              className="inline-flex items-center gap-3 text-[22px] text-ink"
            >
              <PhoneIcon size={22} className="text-red" aria-hidden />
              <span className="tabular">{PHONE_DISPLAY}</span>
            </a>
            <div data-extra>
              <Logo />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
