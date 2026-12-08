"use client";

import { useEffect, useMemo, useRef } from "react";
import map from "@/data/us-map.json";
import type { Place } from "@/lib/places";

const W = map.width;
const H = map.height;
const NAVY = "19,41,75";
const RED = "214,31,44";

/** Example lanes shown while no route is entered. Labeled as examples in the UI. */
const LANES: [string, string][] = [
  ["Chicago", "Dallas"],
  ["Atlanta", "New York"],
  ["Los Angeles", "Phoenix"],
  ["Seattle", "Denver"],
  ["Charlotte", "Nashville"],
  ["Houston", "Memphis"],
  ["Kansas City", "Minneapolis"],
  ["Salt Lake City", "Las Vegas"],
  ["Jacksonville", "Miami"],
  ["Detroit", "Columbus"],
];

type Pt = { x: number; y: number };

function arcPoint(a: Pt, b: Pt, t: number): Pt {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const lift = Math.min(140, len * 0.24);
  // Control point lifted "north" (toward smaller y) for a pleasant arc.
  let nx = -dy / len;
  let ny = dx / len;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const cx = mx + nx * lift;
  const cy = my + ny * lift;
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * cx + t * t * b.x, y: u * u * a.y + 2 * u * t * cy + t * t * b.y };
}

const city = (name: string) => map.cities.find((c) => c.name === name)!;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const back = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

type Props = { from: Place | null; to: Place | null };

export function UsDotMap({ from, to }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const routeRef = useRef<{ a: Pt; b: Pt; since: number } | null>(null);

  const delays = useMemo(
    () => map.dots.map(([x, y], i) => (x / W) * 0.7 + (Math.sin(i * 12.9898) * 0.5 + 0.5) * 0.3 + (y / H) * 0.05),
    [],
  );

  // Track route changes without restarting the loop.
  useEffect(() => {
    routeRef.current =
      from && to && (from.x !== to.x || from.y !== to.y)
        ? { a: { x: from.x, y: from.y }, b: { x: to.x, y: to.y }, since: performance.now() }
        : null;
  }, [from, to]);

  useEffect(() => {
    const c = canvas.current;
    const w = wrap.current;
    if (!c || !w) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let scale = 1;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = w.getBoundingClientRect();
      c.width = Math.max(1, Math.round(r.width * dpr));
      c.height = Math.max(1, Math.round(r.height * dpr));
      scale = (r.width / W) * dpr;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(w);

    let revealStart = -1;
    let visible = false;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && revealStart < 0) revealStart = performance.now();
        if (visible) loop(performance.now());
      },
      { threshold: 0.15 },
    );
    io.observe(w);

    const dotR = 1.75;
    const drawArc = (a: Pt, b: Pt, t0: number, t1: number, color: string, width: number) => {
      ctx.beginPath();
      const steps = 48;
      for (let i = 0; i <= steps; i++) {
        const t = t0 + ((t1 - t0) * i) / steps;
        const p = arcPoint(a, b, t);
        if (i === 0) ctx.moveTo(p.x * scale, p.y * scale);
        else ctx.lineTo(p.x * scale, p.y * scale);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = width * dpr;
      ctx.lineCap = "round";
      ctx.stroke();
    };
    const trail = (a: Pt, b: Pt, head: number, length: number, rgb: string, width: number) => {
      const segs = 18;
      for (let i = 0; i < segs; i++) {
        const t1 = head - (length * i) / segs;
        const t0 = head - (length * (i + 1)) / segs;
        if (t1 <= 0) break;
        drawArc(a, b, Math.max(0, t0), t1, `rgba(${rgb},${(1 - i / segs) * 0.9})`, width);
      }
      const p = arcPoint(a, b, head);
      ctx.beginPath();
      ctx.arc(p.x * scale, p.y * scale, 3.4 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.x * scale, p.y * scale, 7 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb},0.18)`;
      ctx.fill();
    };
    const pin = (p: Pt, k: number, rgb: string) => {
      if (k <= 0) return;
      ctx.beginPath();
      ctx.arc(p.x * scale, p.y * scale, 6.5 * dpr * k, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2.5 * dpr;
      ctx.strokeStyle = `rgb(${rgb})`;
      ctx.stroke();
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, c.width, c.height);
      const reveal = reduce ? 2 : revealStart < 0 ? 0 : (now - revealStart) / 1700;
      const route = routeRef.current;

      // Dots, with a soft highlight near the active route.
      for (let i = 0; i < map.dots.length; i++) {
        const [x, y] = map.dots[i];
        const t = Math.min(1, Math.max(0, (reveal - delays[i]) / 0.35));
        if (t <= 0) continue;
        let alpha = 0.2;
        if (route) {
          const mid = arcPoint(route.a, route.b, 0.5);
          const d = Math.min(Math.hypot(x - route.a.x, y - route.a.y), Math.hypot(x - route.b.x, y - route.b.y), Math.hypot(x - mid.x, y - mid.y));
          if (d < 60) alpha += (1 - d / 60) * 0.25;
        }
        const k = reduce ? 1 : back(t);
        ctx.beginPath();
        ctx.arc(x * scale, y * scale, dotR * dpr * k, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${NAVY},${alpha * Math.min(1, t * 1.4)})`;
        ctx.fill();
      }

      const routesOn = reveal > 0.9;
      if (route) {
        const age = reduce ? 10 : (now - route.since) / 1000;
        const drawn = easeOut(Math.min(1, age / 1.1));
        drawArc(route.a, route.b, 0, 1, `rgba(${RED},0.16)`, 6);
        drawArc(route.a, route.b, 0, drawn, `rgba(${RED},0.95)`, 2.2);
        pin(route.a, reduce ? 1 : back(Math.min(1, age / 0.45)), RED);
        pin(route.b, reduce ? 1 : back(Math.min(1, Math.max(0, (age - 0.9) / 0.45))), RED);
        if (!reduce && age > 1.1) {
          const head = ((age - 1.1) / 2.6) % 1;
          trail(route.a, route.b, head, 0.22, "11,27,51", 2.6);
        }
      } else if (routesOn) {
        // Two example lanes at a time, staggered.
        const period = 3.4;
        const sec = reduce ? 0 : (now - revealStart) / 1000 - 1.5;
        for (let k = 0; k < 2; k++) {
          const s = sec - k * (period / 2);
          if (s < 0) continue;
          const idx = (Math.floor(s / period) * 2 + k) % LANES.length;
          const local = (s % period) / period;
          const [na, nb] = LANES[idx];
          const a = city(na);
          const b = city(nb);
          const fade = local < 0.8 ? 1 : 1 - (local - 0.8) / 0.2;
          const grow = easeOut(Math.min(1, local / 0.45));
          drawArc(a, b, 0, grow, `rgba(${NAVY},${0.5 * fade})`, 1.6);
          pin(a, back(Math.min(1, local / 0.12)) * fade, NAVY);
          if (local > 0.45) pin(b, back(Math.min(1, (local - 0.45) / 0.12)) * fade, NAVY);
          if (local > 0.05 && local < 0.8) trail(a, b, Math.min(1, local / 0.6), 0.2, RED, 2.2);
        }
      }
    };

    const loop = (now: number) => {
      cancelAnimationFrame(raf);
      draw(now);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    };

    if (reduce) draw(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [delays]);

  return (
    <div ref={wrap} className="relative aspect-[1000/620] w-full">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" aria-hidden />
      {from && to && (
        <>
          <MapLabel p={from} />
          <MapLabel p={to} />
        </>
      )}
    </div>
  );
}

function MapLabel({ p }: { p: Place }) {
  const left = (p.x / W) * 100;
  const top = (p.y / H) * 100;
  const flip = left > 70;
  return (
    <span
      className="pointer-events-none absolute rounded-full bg-white px-3 py-1 text-[13px] font-medium whitespace-nowrap text-ink shadow-[0_6px_20px_-10px_rgba(11,27,51,0.5)] ring-1 ring-ink/10"
      style={{ left: `${left}%`, top: `${top}%`, transform: `translate(${flip ? "-100%" : "-50%"}, calc(-100% - 12px))` }}
    >
      {p.label}
    </span>
  );
}
