"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowDownIcon, FlagCheckeredIcon, MapPinIcon } from "@phosphor-icons/react";
import { HeroVideo } from "./HeroVideo";
import { Button } from "@/components/site/Button";
import { scrollToId, useLenis } from "@/components/site/SmoothScroll";
import { sendPrefill } from "@/lib/quote";

function RouteBar() {
  const lenis = useLenis();
  const [pickup, setPickup] = useState("");
  const [delivery, setDelivery] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    sendPrefill({ pickup: pickup.trim(), delivery: delivery.trim() });
    scrollToId(lenis, "quote", -24);
  };

  const field =
    "peer w-full bg-transparent text-[15px] text-ink placeholder:text-steel-400 focus:outline-none";

  return (
    <form
      onSubmit={submit}
      aria-label="Start a quote"
      className="hidden items-center gap-1 rounded-full bg-white/78 p-1.5 shadow-[0_18px_50px_-24px_rgba(11,27,51,0.45)] ring-1 ring-white/70 backdrop-blur-xl md:flex"
    >
      <label className="flex min-w-0 flex-1 cursor-text items-center gap-3 rounded-full py-2 pr-3 pl-5 transition-colors hover:bg-white/70 focus-within:bg-white">
        <MapPinIcon size={20} className="shrink-0 text-navy" aria-hidden />
        <span className="flex min-w-0 flex-col">
          <span className="text-[12px] font-medium text-steel">Pickup</span>
          <input
            name="pickup"
            autoComplete="address-level2"
            placeholder="City or ZIP"
            value={pickup}
            onChange={(e) => setPickup(e.target.value)}
            className={field}
          />
        </span>
      </label>
      <span aria-hidden className="h-8 w-px bg-ink/10" />
      <label className="flex min-w-0 flex-1 cursor-text items-center gap-3 rounded-full py-2 pr-3 pl-5 transition-colors hover:bg-white/70 focus-within:bg-white">
        <FlagCheckeredIcon size={20} className="shrink-0 text-navy" aria-hidden />
        <span className="flex min-w-0 flex-col">
          <span className="text-[12px] font-medium text-steel">Delivery</span>
          <input
            name="delivery"
            autoComplete="off"
            placeholder="City or ZIP"
            value={delivery}
            onChange={(e) => setDelivery(e.target.value)}
            className={field}
          />
        </span>
      </label>
      <Button type="submit" variant="primary">
        Request a quote
      </Button>
    </form>
  );
}

export function Hero() {
  const lenis = useLenis();
  const section = useRef<HTMLElement>(null);

  // Skip past the pinned drive to the next section.
  const skip = () => {
    const el = section.current;
    if (!el) return;
    const end = el.offsetTop + el.offsetHeight - window.innerHeight + 2;
    if (lenis) lenis.scrollTo(end, { duration: 2.2 });
    else window.scrollTo({ top: end, behavior: "smooth" });
  };

  return (
    // The section is taller than the screen: while it scrolls, the card stays pinned and the truck drives.
    <section ref={section} id="top" aria-labelledby="hero-title" className="relative h-[250svh] motion-reduce:h-auto">
      <div className="sticky top-0 h-[100svh] min-h-[656px] p-2 motion-reduce:relative">
      <div className="relative h-full overflow-hidden rounded-[12px] bg-[#d9d6cf]">
        <HeroVideo trigger={section} />

        {/* Light wash over the upper frame keeps the headline and copy readable over the busy landscape. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[70%]"
          style={{
            background:
              "linear-gradient(180deg, rgba(246,247,248,0.78) 0%, rgba(246,247,248,0.62) 50%, rgba(246,247,248,0) 100%)",
          }}
        />

        {/*
          Lightship's split horizon promise, staggered: the first phrase holds the left edge,
          the second answers from the right one row lower, the support copy fills the gap.
        */}
        <div className="absolute inset-x-0 top-[15%] px-5 sm:px-10 lg:top-[17%]">
          <h1 id="hero-title" className="display text-ink text-[clamp(2.55rem,6.3vw,6rem)]">
            <span className="block overflow-hidden pb-[0.1em]">
              <span className="hero-line-inner block" style={{ animationDelay: "120ms" }}>
                Reliable box trucks.
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.1em] lg:-mt-[0.02em] lg:text-right">
              <span className="hero-line-inner block" style={{ animationDelay: "260ms" }}>
                On time, nationwide.
              </span>
            </span>
          </h1>
          <p
            className="hero-fade mt-5 max-w-[36ch] text-[17px] leading-[1.45] text-ink/80 sm:text-[18px] lg:-mt-[3.9em] lg:max-w-[30ch]"
            style={{ animationDelay: "520ms" }}
          >
            26 ft straight trucks with hydraulic liftgates, for shippers and brokers who need freight delivered on
            schedule. Dock or no dock.
          </p>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-4 sm:p-6">
          <div className="hero-fade w-full max-w-[760px]" style={{ animationDelay: "700ms" }}>
            <RouteBar />
            <Button
              variant="primary"
              size="lg"
              className="md:hidden"
              onClick={() => scrollToId(lenis, "quote", -16)}
            >
              Request a quote
            </Button>
          </div>
          <button
            type="button"
            onClick={skip}
            aria-label="Scroll down"
            className="hero-fade grid size-12 shrink-0 place-items-center rounded-full bg-white/70 text-ink ring-1 ring-white/60 backdrop-blur-xl transition-colors hover:bg-white"
            style={{ animationDelay: "900ms" }}
          >
            <ArrowDownIcon size={18} weight="bold" className="animate-bounce motion-reduce:animate-none" />
          </button>
        </div>
      </div>
      </div>
    </section>
  );
}
