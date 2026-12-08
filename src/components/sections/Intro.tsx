import ScrollReveal from "@/components/reactbits/ScrollReveal";

/** Lightship's large editorial statement, revealed word by word as it scrolls into view. */
export function Intro() {
  return (
    <section aria-label="About Nordstar Cargo" className="px-5 pt-28 pb-24 sm:px-10 lg:px-16 lg:pt-40 lg:pb-32">
      <ScrollReveal
        baseOpacity={0.14}
        enableBlur
        blurStrength={3}
        baseRotation={0}
        containerClassName="max-w-[1220px]"
        textClassName="text-[clamp(1.85rem,3.6vw,3.45rem)] leading-[1.12] tracking-[-0.035em] text-ink [font-stretch:110%]"
        wordAnimationEnd="bottom 55%"
      >
        Nordstar Cargo moves freight for shippers and brokers across the United States. Our 26 ft box trucks pick up on
        schedule, carry every pallet with care and set it down at the door, dock or no dock.
      </ScrollReveal>
    </section>
  );
}
