"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PhoneIcon } from "@phosphor-icons/react";
import { Logo } from "./Logo";
import { Button, RollLink } from "./Button";
import { MenuDrawer } from "./MenuDrawer";
import { scrollToId, useLenis } from "./SmoothScroll";
import { NAV_LINKS, PHONE_DISPLAY, PHONE_TEL } from "@/lib/site";

gsap.registerPlugin(ScrollTrigger);

/**
 * Floating navigation (Lightship): links left, identity centered, conversion right.
 * Minimal top morph: at the top it spans the hero frame; once the story starts it
 * condenses into a narrower glass bar with a red progress line along its edge (Waabi).
 */
export function Nav() {
  const lenis = useLenis();
  const [compact, setCompact] = useState(false);
  const progress = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const prog = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        setCompact(self.scroll() > 80);
        if (progress.current) progress.current.style.transform = `scaleX(${self.progress.toFixed(4)})`;
      },
      onRefresh: (self) => setCompact(self.scroll() > 80),
    });
    return () => prog.kill();
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scrollToId(lenis, id, -16);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 sm:px-[18px] sm:pt-[18px]">
      <div
        className={`pointer-events-auto relative grid w-full grid-cols-[1fr_auto_1fr] items-center overflow-hidden rounded-[14px] transition-[max-width,background-color,box-shadow,padding] duration-700 ease-out-expo ${
          compact
            ? "max-w-[980px] bg-white/72 py-2 pr-2 pl-5 shadow-[0_12px_40px_-18px_rgba(11,27,51,0.35)] ring-1 ring-ink/[0.06] backdrop-blur-2xl"
            : "max-w-[1600px] bg-transparent py-2.5 pr-2.5 pl-4"
        }`}
      >
        <nav aria-label="Primary" className="hidden items-center gap-7 text-[15px] font-medium text-ink lg:flex">
          {NAV_LINKS.slice(0, 3).map((l) => (
            <RollLink key={l.id} href={`#${l.id}`} onClick={go(l.id)} className="py-2">
              {l.label}
            </RollLink>
          ))}
        </nav>
        <div className="lg:hidden" />

        <a href="#top" onClick={go("top")} aria-label="Nordstar Cargo, back to top" className="justify-self-center py-1">
          <Logo />
        </a>

        <div className="flex items-center justify-end gap-2">
          <a
            href={`tel:${PHONE_TEL}`}
            className="group/btn hidden h-12 items-center gap-2 rounded-full px-4 text-[15px] font-medium text-ink transition-colors hover:bg-white/60 xl:inline-flex"
          >
            <PhoneIcon size={18} weight="regular" className="text-red" aria-hidden />
            <span className="tabular">{PHONE_DISPLAY}</span>
          </a>
          <div className="hidden sm:block">
            <Button href="#quote" onClick={go("quote")} variant="primary">
              Request a quote
            </Button>
          </div>
          <div className="lg:hidden">
            <MenuDrawer />
          </div>
        </div>

        <span
          aria-hidden
          className={`absolute right-3 bottom-0 left-3 h-[2px] origin-left overflow-hidden transition-opacity duration-500 ${
            compact ? "opacity-100" : "opacity-0"
          }`}
        >
          <span ref={progress} className="block h-full origin-left scale-x-0 bg-red" />
        </span>
      </div>
    </header>
  );
}
