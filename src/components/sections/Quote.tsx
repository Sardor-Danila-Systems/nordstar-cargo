"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import gsap from "gsap";
import { ArrowRightIcon, CheckIcon, PhoneIcon } from "@phosphor-icons/react";
import { UsDotMap } from "@/components/map/UsDotMap";
import { Button } from "@/components/site/Button";
import { CITY_OPTIONS, resolvePlace, roadMilesEstimate } from "@/lib/places";
import { onPrefill } from "@/lib/quote";
import { PHONE_DISPLAY, PHONE_TEL } from "@/lib/site";

const LIFTGATE = ["Not needed", "Pickup", "Delivery", "Both"] as const;

type Errors = Partial<Record<"pickup" | "delivery" | "name" | "contact" | "email", string>>;

function Field({
  label,
  hint,
  error,
  children,
  id,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[14px] font-medium text-ink">
        {label}
        {hint && <span className="font-normal text-steel"> {hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-[13px] text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

const input =
  "h-[52px] w-full rounded-full bg-white px-5 text-[16px] text-ink ring-1 ring-ink/12 transition-shadow placeholder:text-steel-400 hover:ring-ink/25 focus:ring-2 focus:ring-navy focus:outline-none aria-[invalid=true]:ring-red";

function CountUp({ value }: { value: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const current = useRef({ v: 0 });
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tween = gsap.to(current.current, {
      v: value,
      duration: reduce ? 0 : 1.1,
      ease: "power3.out",
      onUpdate: () => {
        if (el.current) el.current.textContent = Math.round(current.current.v).toLocaleString("en-US");
      },
    });
    return () => {
      tween.kill();
    };
  }, [value]);
  return (
    <span ref={el} className="tabular">
      0
    </span>
  );
}

export function Quote() {
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const [pickup, setPickup] = useState("");
  const [delivery, setDelivery] = useState("");
  const [date, setDate] = useState("");
  const [pallets, setPallets] = useState("");
  const [weight, setWeight] = useState("");
  const [liftgate, setLiftgate] = useState<(typeof LIFTGATE)[number]>("Delivery");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const dateRef = useRef<HTMLInputElement>(null);
  const [today, setToday] = useState<string | undefined>(undefined);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the current date is client-only
    setToday(new Date().toISOString().slice(0, 10));
  }, []);

  const from = useMemo(() => resolvePlace(pickup), [pickup]);
  const to = useMemo(() => resolvePlace(delivery), [delivery]);
  const miles = from && to ? roadMilesEstimate(from, to) : null;

  useEffect(
    () =>
      onPrefill((d) => {
        if (d.pickup) setPickup(d.pickup);
        if (d.delivery) setDelivery(d.delivery);
        window.setTimeout(() => dateRef.current?.focus({ preventScroll: true }), 900);
      }),
    [],
  );

  const validate = (): Errors => {
    const e: Errors = {};
    if (!pickup.trim()) e.pickup = "Enter a pickup city or ZIP.";
    if (!delivery.trim()) e.delivery = "Enter a delivery city or ZIP.";
    if (!name.trim()) e.name = "Tell us who to send the rate to.";
    const digits = phone.replace(/\D/g, "");
    if (!email.trim() && digits.length < 10) e.contact = "Add a phone number or an email so we can send the rate.";
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = "Check the email address.";
    return e;
  };

  const submit = (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      const order: [keyof Errors, string][] = [
        ["pickup", id("pickup")],
        ["delivery", id("delivery")],
        ["name", id("name")],
        ["contact", id("phone")],
        ["email", id("email")],
      ];
      const first = order.find(([k]) => e[k]);
      if (first) document.getElementById(first[1])?.focus();
      return;
    }
    setSending(true);
    // Demo: no backend is connected yet, so the request is only acknowledged on screen.
    window.setTimeout(() => {
      setSending(false);
      setSent(true);
    }, 650);
  };


  return (
    <section id="quote" aria-labelledby="quote-title" className="px-2 pt-2 pb-2">
      <div className="crosshair-field relative overflow-hidden rounded-[12px] bg-mist">
        <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-16 sm:px-10 lg:grid-cols-12 lg:gap-8 lg:px-14 lg:py-28">
          <div className="lg:col-span-5">
            <h2 id="quote-title" className="display text-[clamp(2.4rem,4.2vw,4rem)] text-ink">
              Tell us where it&rsquo;s going.
            </h2>
            <p className="mt-5 max-w-[40ch] text-[17px] leading-[1.5] text-steel">
              Send the route and the load. Dispatch replies with a rate and a pickup time.
            </p>

            {sent ? (
              <div className="mt-10 rounded-[12px] bg-white p-7 ring-1 ring-ink/8" role="status" aria-live="polite">
                <span className="grid size-11 place-items-center rounded-full bg-navy text-white">
                  <CheckIcon size={20} weight="bold" aria-hidden />
                </span>
                <h3 className="mt-5 text-[26px] leading-tight tracking-[-0.02em] text-ink">Request received, {name.split(" ")[0]}.</h3>
                <p className="mt-3 text-[16px] leading-[1.5] text-steel">
                  {from?.label ?? pickup} to {to?.label ?? delivery}
                  {pallets && `, ${pallets} pallet${pallets === "1" ? "" : "s"}`}
                  {liftgate !== "Not needed" && `, liftgate at ${liftgate.toLowerCase()}`}. Dispatch will contact you
                  {email ? ` at ${email}` : ` at ${phone}`} with a rate.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 inline-flex items-center gap-2 text-[15px] font-medium text-navy underline decoration-ink/20 underline-offset-4 hover:decoration-navy"
                >
                  Send another request <ArrowRightIcon size={14} aria-hidden />
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="mt-10 flex flex-col gap-5" aria-label="Request a quote">
                <datalist id={id("cities")}>
                  {CITY_OPTIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Pickup" id={id("pickup")} error={errors.pickup}>
                    <input
                      id={id("pickup")}
                      className={input}
                      list={id("cities")}
                      placeholder="City or ZIP"
                      autoComplete="off"
                      value={pickup}
                      onChange={(e) => setPickup(e.target.value)}
                      aria-invalid={!!errors.pickup}
                      aria-describedby={errors.pickup ? `${id("pickup")}-error` : undefined}
                    />
                  </Field>
                  <Field label="Delivery" id={id("delivery")} error={errors.delivery}>
                    <input
                      id={id("delivery")}
                      className={input}
                      list={id("cities")}
                      placeholder="City or ZIP"
                      autoComplete="off"
                      value={delivery}
                      onChange={(e) => setDelivery(e.target.value)}
                      aria-invalid={!!errors.delivery}
                      aria-describedby={errors.delivery ? `${id("delivery")}-error` : undefined}
                    />
                  </Field>
                </div>
                <div className="grid gap-5 sm:grid-cols-3">
                  <Field label="Pickup date" id={id("date")}>
                    <input
                      ref={dateRef}
                      id={id("date")}
                      type="date"
                      min={today}
                      className={`${input} pr-4`}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  </Field>
                  <Field label="Pallets" id={id("pallets")}>
                    <input
                      id={id("pallets")}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={12}
                      placeholder="1 to 12"
                      className={input}
                      value={pallets}
                      onChange={(e) => setPallets(e.target.value)}
                    />
                  </Field>
                  <Field label="Weight" hint="(lbs)" id={id("weight")}>
                    <input
                      id={id("weight")}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="Total"
                      className={input}
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                    />
                  </Field>
                </div>

                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-[14px] font-medium text-ink">Liftgate needed at</legend>
                  <div className="grid grid-cols-4 gap-1 rounded-full bg-white p-1 ring-1 ring-ink/12">
                    {LIFTGATE.map((opt) => (
                      <label
                        key={opt}
                        className={`relative flex h-11 cursor-pointer items-center justify-center rounded-full text-[14px] font-medium transition-colors duration-200 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-red ${
                          liftgate === opt ? "bg-navy text-white" : "text-ink hover:bg-ink/5"
                        }`}
                      >
                        <input
                          type="radio"
                          name="liftgate"
                          value={opt}
                          checked={liftgate === opt}
                          onChange={() => setLiftgate(opt)}
                          className="sr-only"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Your name" id={id("name")} error={errors.name}>
                    <input
                      id={id("name")}
                      className={input}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      aria-invalid={!!errors.name}
                      aria-describedby={errors.name ? `${id("name")}-error` : undefined}
                    />
                  </Field>
                  <Field label="Company" hint="(optional)" id={id("company")}>
                    <input
                      id={id("company")}
                      className={input}
                      autoComplete="organization"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                    />
                  </Field>
                  <Field label="Phone" id={id("phone")} error={errors.contact}>
                    <input
                      id={id("phone")}
                      type="tel"
                      className={input}
                      autoComplete="tel"
                      placeholder="(555) 000-0000"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      aria-invalid={!!errors.contact}
                      aria-describedby={errors.contact ? `${id("phone")}-error` : undefined}
                    />
                  </Field>
                  <Field label="Email" id={id("email")} error={errors.email}>
                    <input
                      id={id("email")}
                      type="email"
                      className={input}
                      autoComplete="email"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={!!errors.email}
                      aria-describedby={errors.email ? `${id("email")}-error` : undefined}
                    />
                  </Field>
                </div>

                <Field label="Load details" hint="(optional)" id={id("notes")}>
                  <textarea
                    id={id("notes")}
                    rows={3}
                    placeholder="Commodity, dimensions, appointment times, dock access"
                    className="w-full resize-none rounded-[22px] bg-white px-5 py-4 text-[16px] text-ink ring-1 ring-ink/12 transition-shadow placeholder:text-steel-400 hover:ring-ink/25 focus:ring-2 focus:ring-navy focus:outline-none"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Field>

                <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <Button type="submit" variant="primary" size="lg" disabled={sending} className="active:scale-[0.95]">
                    {sending ? "Sending" : "Request a quote"}
                  </Button>
                  <a href={`tel:${PHONE_TEL}`} className="inline-flex items-center gap-2 text-[15px] text-steel hover:text-ink">
                    <PhoneIcon size={16} className="text-red" aria-hidden />
                    Or call dispatch <span className="tabular text-ink">{PHONE_DISPLAY}</span>
                  </a>
                </div>
              </form>
            )}
          </div>

          <div className="lg:col-span-7 lg:pl-6">
            <div className="lg:sticky lg:top-28">
              <UsDotMap from={from} to={to} />
              <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-ink/10 pt-5" aria-live="polite">
                {from && to && miles ? (
                  <>
                    <p className="text-[17px] text-ink">
                      {from.label} <span className="text-steel">to</span> {to.label}
                    </p>
                    <p className="text-right">
                      <span className="display text-[40px] text-ink">
                        <CountUp value={miles} /> <span className="text-[20px] tracking-normal">mi</span>
                      </span>
                      <span className="block text-[13px] text-steel">Approximate driving distance</span>
                    </p>
                  </>
                ) : (
                  <p className="max-w-[56ch] text-[15px] leading-[1.5] text-steel">
                    Local, regional and cross-country loads across the lower 48. Enter a pickup and a delivery to see
                    your lane. The lanes shown now are examples.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
