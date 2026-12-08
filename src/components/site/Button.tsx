import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";

type Variant = "primary" | "navy" | "ghost" | "glass";
type Size = "md" | "lg";

type Common = {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
  className?: string;
  /** Show the arrow chip (liquid arrow). Defaults to true for primary and navy. */
  arrow?: boolean;
};

type AsLink = Common & { href: string } & Omit<ComponentPropsWithoutRef<"a">, "className" | "children">;
type AsButton = Common & { href?: undefined } & Omit<ComponentPropsWithoutRef<"button">, "className" | "children">;

const base =
  "group/btn relative isolate inline-flex shrink-0 select-none items-center overflow-hidden rounded-full font-medium whitespace-nowrap transition-[background-color,color,box-shadow,transform] duration-200 ease-out active:scale-[0.97] active:duration-100 disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-red text-white",
  navy: "bg-navy text-white",
  ghost: "bg-transparent text-ink ring-1 ring-inset ring-ink/15 hover:ring-ink/35",
  glass: "bg-white/70 text-ink ring-1 ring-inset ring-white/60 backdrop-blur-xl hover:bg-white/90",
};

const fill: Record<Variant, string> = {
  primary: "bg-red-700",
  navy: "bg-navy-700",
  ghost: "bg-ink/5",
  glass: "bg-white",
};

function Rollover({ children }: { children: ReactNode }) {
  return (
    <span className="relative block overflow-hidden">
      <span className="block transition-transform duration-500 ease-out-expo group-hover/btn:-translate-y-full">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-out-expo group-hover/btn:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}

function Inner({ variant = "primary", size = "md", arrow, children }: Common) {
  const showArrow = arrow ?? (variant === "primary" || variant === "navy");
  const h = size === "lg" ? "h-14 text-[16px]" : "h-12 text-[15px]";
  const chip = size === "lg" ? "size-11" : "size-9";
  return (
    <>
      {showArrow && (
        <span
          aria-hidden
          className={`absolute top-1/2 right-1.5 -z-10 ${chip} -translate-y-1/2 scale-100 rounded-full ${fill[variant]} transition-transform duration-[650ms] ease-out-expo group-hover/btn:scale-[14]`}
        />
      )}
      <span className={`flex items-center ${h} ${showArrow ? "pr-1.5 pl-6" : "px-6"} gap-3`}>
        <Rollover>{children}</Rollover>
        {showArrow && (
          <span
            aria-hidden
            className={`relative grid ${chip} place-items-center overflow-hidden rounded-full ${
              variant === "primary" ? "bg-white text-red" : "bg-white text-navy"
            }`}
          >
            <span className="flex -translate-x-1/2 transition-transform duration-500 ease-out-expo group-hover/btn:translate-x-0">
              <span className={`grid ${chip} place-items-center`}>
                <ArrowRightIcon size={size === "lg" ? 18 : 16} weight="bold" />
              </span>
              <span className={`grid ${chip} place-items-center`}>
                <ArrowRightIcon size={size === "lg" ? 18 : 16} weight="bold" />
              </span>
            </span>
          </span>
        )}
      </span>
    </>
  );
}

export function Button(props: AsLink | AsButton) {
  const { variant = "primary", size = "md", className = "", children, arrow, ...rest } = props;
  const cls = `${base} ${variants[variant]} ${className}`;
  if (props.href !== undefined) {
    const linkRest = rest as Omit<AsLink, keyof Common>;
    return (
      <a {...linkRest} className={cls}>
        <Inner variant={variant} size={size} arrow={arrow}>
          {children}
        </Inner>
      </a>
    );
  }
  const btnRest = rest as Omit<AsButton, keyof Common>;
  return (
    <button type="button" {...btnRest} className={cls}>
      <Inner variant={variant} size={size} arrow={arrow}>
        {children}
      </Inner>
    </button>
  );
}

/** Text link with the rollover hover, used in navigation. */
export function RollLink({
  children,
  className = "",
  ...rest
}: ComponentPropsWithoutRef<"a"> & { children: ReactNode }) {
  return (
    <a {...rest} className={`group/btn inline-flex ${className}`}>
      <Rollover>{children}</Rollover>
    </a>
  );
}
