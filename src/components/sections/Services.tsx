"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { scrollToId, useLenis } from "@/components/site/SmoothScroll";

const SERVICES = [
  {
    title: "Freight transportation",
    text: "Local, regional and nationwide delivery for your business.",
    img: "/photos/freight-highway.jpg",
    alt: "A white box truck and a flatbed truck driving on a highway",
    points: ["A dedicated truck for your shipment", "Local runs, regional lanes, cross-country loads", "Pickup and delivery appointments kept"],
  },
  {
    title: "Liftgate service",
    text: "Hydraulic liftgates for loading and unloading where there is no dock.",
    img: "/renders/liftgate-service.jpg",
    alt: "Nordstar box truck with the rear door open and a wrapped pallet on a pallet jack on the raised liftgate",
    points: ["Ground-level pickup and delivery", "Stores, job sites, offices and homes", "No forklift needed at either end"],
  },
  {
    title: "Expedited delivery",
    text: "Time-critical shipments moved direct, without transfers.",
    img: "/photos/expedited-dusk.jpg",
    alt: "A truck on an open highway at dusk",
    points: ["One truck, one load, straight through", "Pickup as soon as your freight is ready", "Updates from pickup to delivery"],
  },
  {
    title: "Pallet handling",
    text: "A pallet jack on every truck for safe, efficient cargo handling.",
    img: "/photos/pallet-jack-aerial.jpg",
    alt: "Top view of a worker pulling a yellow pallet jack across a paved yard",
    points: ["Standard 48 by 40 in pallets", "Loads secured before every move", "Careful handling at every stop"],
  },
];

function ServiceCard({ s, i }: { s: (typeof SERVICES)[number]; i: number }) {
  const lenis = useLenis();
  const [open, setOpen] = useState(false);
  const panelId = `service-${i}`;
  return (
    <article className="group/card relative h-[460px] w-[84vw] shrink-0 snap-start overflow-hidden rounded-[12px] bg-ink sm:w-[520px] lg:h-[520px] lg:w-[600px]">
      <Image
        src={s.img}
        alt={s.alt}
        fill
        sizes="(min-width: 1024px) 600px, (min-width: 640px) 520px, 84vw"
        className="object-cover transition-transform duration-[1400ms] ease-out-expo group-hover/card:scale-[1.04]"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/15 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-6 lg:p-8">
        <div>
          <h3 className="text-[26px] leading-tight tracking-[-0.02em] text-white lg:text-[30px]">{s.title}</h3>
          <p className="mt-2 max-w-[32ch] text-[16px] leading-[1.45] text-white/85">{s.text}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`More about ${s.title.toLowerCase()}`}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-white/20 text-white ring-1 ring-white/30 backdrop-blur-xl transition-[background-color,transform] duration-300 hover:scale-105 hover:bg-white/30"
        >
          <PlusIcon size={20} aria-hidden />
        </button>
      </div>

      {/* Details slide up over the photo (mask transition). */}
      <div
        id={panelId}
        aria-hidden={!open}
        className={`absolute inset-0 flex flex-col bg-canvas p-6 transition-[clip-path] duration-700 ease-out-expo lg:p-8 ${
          open ? "[clip-path:inset(0_0_0_0_round_12px)]" : "pointer-events-none [clip-path:inset(100%_0_0_0_round_12px)]"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-[26px] leading-tight tracking-[-0.02em] text-ink lg:text-[30px]">{s.title}</h3>
          <button
            type="button"
            tabIndex={open ? 0 : -1}
            onClick={() => setOpen(false)}
            aria-label="Close details"
            className="grid size-12 shrink-0 place-items-center rounded-full bg-porcelain text-ink transition-colors hover:bg-mist"
          >
            <PlusIcon size={20} className="rotate-45" aria-hidden />
          </button>
        </div>
        <ul className="mt-6 flex flex-col">
          {s.points.map((p) => (
            <li key={p} className="flex items-start gap-3 border-t border-rule py-4 text-[17px] text-ink">
              <CheckIcon size={18} weight="bold" className="mt-0.5 shrink-0 text-red" aria-hidden />
              {p}
            </li>
          ))}
        </ul>
        <a
          href="#quote"
          tabIndex={open ? 0 : -1}
          onClick={(e) => {
            e.preventDefault();
            scrollToId(lenis, "quote", -16);
          }}
          className="group/link mt-auto inline-flex items-center gap-2 self-start text-[16px] font-medium text-navy"
        >
          Request a quote
          <ArrowRightIcon size={16} className="transition-transform duration-300 group-hover/link:translate-x-1" aria-hidden />
        </a>
      </div>
    </article>
  );
}

export function Services() {
  const rail = useRef<HTMLDivElement>(null);
  const step = (dir: 1 | -1) => {
    const r = rail.current;
    if (!r) return;
    const card = r.querySelector("article");
    const w = card ? card.getBoundingClientRect().width + 8 : 600;
    r.scrollBy({ left: dir * w, behavior: "smooth" });
  };

  return (
    <section id="services" aria-labelledby="services-title" className="pb-24 lg:pb-36">
      <div className="flex items-end justify-between gap-8 px-5 sm:px-10 lg:px-16">
        <h2 id="services-title" className="display max-w-[15ch] text-[clamp(2.4rem,4.6vw,4.5rem)] text-ink">
          Freight moved the way your business needs it.
        </h2>
        <div className="hidden gap-2 md:flex">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous service"
            className="group/arrow grid size-12 place-items-center overflow-hidden rounded-full bg-porcelain text-ink transition-colors hover:bg-mist"
          >
            <ArrowLeftIcon size={18} className="transition-transform duration-300 group-hover/arrow:-translate-x-0.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next service"
            className="group/arrow grid size-12 place-items-center overflow-hidden rounded-full bg-navy text-white transition-colors hover:bg-navy-700"
          >
            <ArrowRightIcon size={18} className="transition-transform duration-300 group-hover/arrow:translate-x-0.5" aria-hidden />
          </button>
        </div>
      </div>

      <div
        ref={rail}
        className="no-scrollbar mt-12 flex snap-x snap-mandatory scroll-px-5 gap-2 overflow-x-auto px-5 sm:scroll-px-10 sm:px-10 lg:mt-16 lg:scroll-px-16 lg:px-16"
        aria-label="Services"
      >
        {SERVICES.map((s, i) => (
          <ServiceCard key={s.title} s={s} i={i} />
        ))}
        <div aria-hidden className="w-px shrink-0" />
      </div>
    </section>
  );
}
