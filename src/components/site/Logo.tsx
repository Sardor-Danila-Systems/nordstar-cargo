/**
 * Temporary Nordstar Cargo mark until the final logo arrives.
 * Same geometry as the truck livery (see three/textures.ts drawStarMark).
 */
export function StarMark({ className = "", title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 8 64 46" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d="M1 41C20 49 47 41 61 25C49 37.6 23 44 1 41Z" fill="#d61f2c" />
      <path d="M32 10Q34.2 27.8 44.4 30Q34.2 32.2 32 50Q29.8 32.2 19.6 30Q29.8 27.8 32 10Z" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className = "", tone = "ink" }: { className?: string; tone?: "ink" | "white" }) {
  return (
    <span className={`inline-flex items-center gap-2 ${tone === "white" ? "text-white" : "text-navy"} ${className}`}>
      <StarMark className="h-[22px] w-auto" />
      <span className="flex items-baseline gap-1.5 leading-none">
        <span className="text-[17px] font-extrabold italic tracking-[-0.01em] [font-stretch:125%]">NORDSTAR</span>
        <span className="text-[10px] font-semibold tracking-[0.28em] text-red [font-stretch:125%]">CARGO</span>
      </span>
    </span>
  );
}
