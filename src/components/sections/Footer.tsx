"use client";

import { PhoneIcon } from "@phosphor-icons/react";
import { Logo } from "@/components/site/Logo";
import { scrollToId, useLenis } from "@/components/site/SmoothScroll";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/site";

const LINKS = [
  { label: "Services", id: "services" },
  { label: "Equipment", id: "equipment" },
  { label: "Why Nordstar", id: "why" },
  { label: "Request a quote", id: "quote" },
];

export function Footer() {
  const lenis = useLenis();
  return (
    <footer className="px-5 pt-24 pb-6 sm:px-10 lg:px-16 lg:pt-36">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-5">
          <Logo />
          <p className="mt-6 max-w-[30ch] text-[22px] leading-[1.3] tracking-[-0.01em] text-ink">
            Box truck freight for shippers and brokers, local to nationwide.
          </p>
          <a href={`tel:${PHONE_TEL}`} className="mt-8 inline-flex items-center gap-3 text-[17px] text-ink hover:text-red">
            <PhoneIcon size={18} className="text-red" aria-hidden />
            Dispatch <span className="tabular">{PHONE_DISPLAY}</span>
          </a>
        </div>
        <nav aria-label="Footer" className="lg:col-span-6 lg:col-start-7">
          <ul className="border-b border-rule">
            {LINKS.map((l) => (
              <li key={l.id} className="border-t border-rule">
                <a
                  href={`#${l.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToId(lenis, l.id, -16);
                  }}
                  className="group/f flex items-center justify-between py-3.5 text-[22px] tracking-[-0.01em] text-ink"
                >
                  <span className="transition-transform duration-500 ease-out-expo group-hover/f:translate-x-2">{l.label}</span>
                  <span aria-hidden className="text-steel transition-colors group-hover/f:text-red">
                    &rarr;
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <svg viewBox="0 0 1000 150" className="mt-24 w-full text-navy lg:mt-32" role="img" aria-label="Nordstar">
        <text
          x="0"
          y="128"
          textLength="1000"
          lengthAdjust="spacingAndGlyphs"
          fill="currentColor"
          style={{ fontWeight: 800, fontStyle: "italic", fontStretch: "125%", fontSize: 160, letterSpacing: "-0.01em" }}
        >
          NORDSTAR
        </text>
      </svg>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5 text-[14px] text-steel">
        <span>&copy; 2026 Nordstar Cargo. All rights reserved.</span>
        <span>26 ft box trucks with liftgate. Lower 48.</span>
      </div>
    </footer>
  );
}
