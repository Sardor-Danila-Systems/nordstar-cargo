import * as THREE from "three";

/* Canvas-drawn textures. Everything here runs in the browser only. */

const NAVY = "#14294a";
const RED = "#d61f2c";

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  return { canvas, ctx };
}

function toTexture(canvas: HTMLCanvasElement, { srgb = true, repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic pseudo random, so textures look the same on every load. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The site's display family, read from the next/font CSS variable. */
export function displayFamily() {
  if (typeof window === "undefined") return "sans-serif";
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-mona").trim();
  return v || "sans-serif";
}

export async function ensureDisplayFont() {
  const family = displayFamily();
  try {
    await Promise.all([
      document.fonts.load(`italic 800 100px ${family}`),
      document.fonts.load(`600 100px ${family}`),
      document.fonts.load(`400 100px ${family}`),
    ]);
  } catch {
    /* fall back to whatever is available */
  }
  return family;
}

/** Four-point north star with a red orbit swoosh. Drawn centered at (cx, cy) with height h. */
export function drawStarMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  h: number,
  { star = NAVY, swoosh = RED } = {},
) {
  const r = h / 2;
  // Swoosh: an arc sweeping under the star from lower left up to the right.
  ctx.save();
  ctx.fillStyle = swoosh;
  ctx.beginPath();
  ctx.moveTo(cx - r * 1.55, cy + r * 0.55);
  ctx.bezierCurveTo(cx - r * 0.6, cy + r * 0.95, cx + r * 0.75, cy + r * 0.55, cx + r * 1.45, cy - r * 0.25);
  ctx.bezierCurveTo(cx + r * 0.85, cy + r * 0.38, cx - r * 0.45, cy + r * 0.7, cx - r * 1.55, cy + r * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Star: long vertical points, shorter horizontal points, concave flanks.
  const v = r;
  const hz = r * 0.62;
  const k = r * 0.11;
  ctx.save();
  ctx.fillStyle = star;
  ctx.beginPath();
  ctx.moveTo(cx, cy - v);
  ctx.quadraticCurveTo(cx + k, cy - k, cx + hz, cy);
  ctx.quadraticCurveTo(cx + k, cy + k, cx, cy + v);
  ctx.quadraticCurveTo(cx - k, cy + k, cx - hz, cy);
  ctx.quadraticCurveTo(cx - k, cy - k, cx, cy - v);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function setStretch(ctx: CanvasRenderingContext2D, value: CanvasFontStretch) {
  try {
    ctx.fontStretch = value;
  } catch {
    /* unsupported */
  }
}

/** Box side livery. `frontOnRight` mirrors the swoosh so it always sweeps toward the cab. */
export function createLiveryTexture(family: string, frontOnRight: boolean) {
  const W = 3072;
  const H = 1018;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.clearRect(0, 0, W, H);

  const X = (x: number) => (frontOnRight ? x : W - x);

  // Long red band that lifts into a swoosh near the cab.
  ctx.fillStyle = RED;
  ctx.beginPath();
  ctx.moveTo(X(0), H * 0.805);
  ctx.lineTo(X(W * 0.6), H * 0.805);
  ctx.bezierCurveTo(X(W * 0.78), H * 0.805, X(W * 0.88), H * 0.62, X(W), H * 0.36);
  ctx.lineTo(X(W), H * 0.47);
  ctx.bezierCurveTo(X(W * 0.9), H * 0.72, X(W * 0.79), H * 0.865, X(W * 0.6), H * 0.865);
  ctx.lineTo(X(0), H * 0.865);
  ctx.closePath();
  ctx.fill();

  // Navy pinstripe under the band.
  ctx.fillStyle = NAVY;
  ctx.beginPath();
  ctx.moveTo(X(0), H * 0.888);
  ctx.lineTo(X(W * 0.6), H * 0.888);
  ctx.bezierCurveTo(X(W * 0.8), H * 0.888, X(W * 0.9), H * 0.74, X(W), H * 0.52);
  ctx.lineTo(X(W), H * 0.545);
  ctx.bezierCurveTo(X(W * 0.905), H * 0.765, X(W * 0.805), H * 0.902, X(W * 0.6), H * 0.902);
  ctx.lineTo(X(0), H * 0.902);
  ctx.closePath();
  ctx.fill();

  // Logo block, centered on the box.
  const markH = H * 0.4;
  ctx.font = `italic 800 ${Math.round(H * 0.25)}px ${family}`;
  setStretch(ctx, "expanded");
  const word = "NORDSTAR";
  const wordW = ctx.measureText(word).width;
  const gap = H * 0.08;
  const blockW = markH * 1.1 + gap + wordW;
  const left = W * 0.47 - blockW / 2;
  drawStarMark(ctx, left + markH * 0.55, H * 0.4, markH);

  ctx.fillStyle = NAVY;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(word, left + markH * 1.1 + gap, H * 0.5);

  ctx.font = `600 ${Math.round(H * 0.075)}px ${family}`;
  setStretch(ctx, "expanded");
  ctx.fillStyle = RED;
  const cargo = "C A R G O";
  ctx.fillText(cargo, left + markH * 1.1 + gap + H * 0.02, H * 0.625);
  const cargoW = ctx.measureText(cargo).width;
  ctx.fillStyle = NAVY;
  ctx.font = `500 ${Math.round(H * 0.05)}px ${family}`;
  setStretch(ctx, "normal");
  ctx.fillText("Liftgate box trucks  /  Nationwide", left + markH * 1.1 + gap + cargoW + H * 0.09, H * 0.62);

  return toTexture(canvas);
}

/** Rear roll-up door artwork: small logo and DOT conspicuity tape. */
export function createRearDoorTexture(family: string) {
  const W = 1024;
  const H = 1082;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#eef1f4";
  ctx.fillRect(0, 0, W, H);

  const markH = 120;
  ctx.font = `italic 800 92px ${family}`;
  setStretch(ctx, "expanded");
  const wordW = ctx.measureText("NORDSTAR").width;
  const total = markH * 1.1 + 28 + wordW;
  const left = W / 2 - total / 2;
  drawStarMark(ctx, left + markH * 0.55, 250, markH);
  ctx.fillStyle = NAVY;
  ctx.fillText("NORDSTAR", left + markH * 1.1 + 28, 282);

  // DOT tape: alternating red and white, 2 in tall, along the bottom.
  const tapeY = H - 70;
  const seg = 92;
  for (let x = 0, i = 0; x < W; x += seg, i++) {
    ctx.fillStyle = i % 2 === 0 ? RED : "#ffffff";
    ctx.fillRect(x, tapeY, seg, 30);
  }
  return toTexture(canvas);
}

/** Red and white conspicuity tape, repeating along U. */
export function createDotTapeTexture() {
  const { canvas, ctx } = makeCanvas(256, 32);
  ctx.fillStyle = RED;
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = "#f8f8f8";
  ctx.fillRect(128, 0, 128, 32);
  return toTexture(canvas, { repeat: true });
}

/** Hardwood floor planks running along U. */
export function createWoodTexture() {
  const W = 1024;
  const H = 512;
  const { canvas, ctx } = makeCanvas(W, H);
  const rnd = seeded(7);
  const planks = 9;
  const ph = H / planks;
  for (let i = 0; i < planks; i++) {
    const tone = 0.86 + rnd() * 0.22;
    const r = Math.round(150 * tone);
    const g = Math.round(108 * tone);
    const b = Math.round(70 * tone);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, i * ph, W, ph);
    for (let k = 0; k < 26; k++) {
      ctx.strokeStyle = `rgba(60,38,18,${0.06 + rnd() * 0.08})`;
      ctx.lineWidth = 1 + rnd() * 1.5;
      const y = i * ph + rnd() * ph;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.3, y + (rnd() - 0.5) * 6, W * 0.6, y + (rnd() - 0.5) * 6, W, y + (rnd() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(40,24,10,0.55)";
    ctx.fillRect(0, i * ph, W, 2);
    // Butt joints
    const joint = rnd() * W;
    ctx.fillRect(joint, i * ph, 2, ph);
  }
  return toTexture(canvas, { repeat: true });
}

/** Aluminum diamond tread plate for the liftgate platform. */
export function createTreadTexture() {
  const S = 256;
  const { canvas, ctx } = makeCanvas(S, S);
  ctx.fillStyle = "#b9bfc7";
  ctx.fillRect(0, 0, S, S);
  const step = 32;
  for (let y = 0; y < S + step; y += step) {
    for (let x = 0; x < S + step; x += step) {
      const ox = (y / step) % 2 === 0 ? 0 : step / 2;
      const cx = x + ox;
      const cy = y;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(((y / step) % 2 === 0 ? 1 : -1) * Math.PI / 4);
      ctx.fillStyle = "#dfe3e8";
      ctx.fillRect(-11, -2.4, 22, 3.2);
      ctx.fillStyle = "#8f969f";
      ctx.fillRect(-11, 0.8, 22, 1.6);
      ctx.restore();
    }
  }
  return toTexture(canvas, { repeat: true });
}

/** E-track rail: steel strip with a row of slots. */
export function createEtrackTexture() {
  const { canvas, ctx } = makeCanvas(512, 64);
  ctx.fillStyle = "#b8bec6";
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = "#3b414a";
  for (let x = 10; x < 512; x += 32) {
    ctx.beginPath();
    ctx.roundRect(x, 20, 18, 24, 5);
    ctx.fill();
  }
  return toTexture(canvas, { repeat: true });
}

/**
 * Two-lane highway, 24 m long tile (two 12 m dash periods), 9.7 m wide.
 * Canvas top maps to z = -6.7 (left shoulder, yellow edge line).
 */
export function createRoadTexture() {
  const W = 2048;
  const H = 832;
  const { canvas, ctx } = makeCanvas(W, H);
  const rnd = seeded(11);
  const pxPerM = H / 9.7;
  const zToY = (z: number) => (z + 6.7) * pxPerM;

  // Shoulders
  ctx.fillStyle = "#9a9b98";
  ctx.fillRect(0, 0, W, H);
  // Asphalt between the edge lines
  ctx.fillStyle = "#6c7076";
  ctx.fillRect(0, zToY(-5.62), W, zToY(1.9) - zToY(-5.62));

  // Aggregate noise
  for (let i = 0; i < 26000; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const l = rnd();
    ctx.fillStyle = l > 0.5 ? `rgba(255,255,255,${0.03 + rnd() * 0.05})` : `rgba(0,0,0,${0.04 + rnd() * 0.07})`;
    ctx.fillRect(x, y, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  // Tire wear in the lanes
  const wear = (z: number) => {
    const g = ctx.createLinearGradient(0, zToY(z - 0.5), 0, zToY(z + 0.5));
    g.addColorStop(0, "rgba(40,42,46,0)");
    g.addColorStop(0.5, "rgba(40,42,46,0.16)");
    g.addColorStop(1, "rgba(40,42,46,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, zToY(z - 0.5), W, pxPerM);
  };
  [-4.6, -2.7, -0.95, 0.95].forEach(wear);

  // Yellow left edge line
  ctx.fillStyle = "#e8c13a";
  ctx.fillRect(0, zToY(-5.55), W, 0.14 * pxPerM);
  // White right edge line
  ctx.fillStyle = "#f2f2ee";
  ctx.fillRect(0, zToY(1.7), W, 0.14 * pxPerM);
  // Dashed lane line: 3 m dash, 9 m gap
  const pxPerMx = W / 24;
  for (const start of [0, 12]) {
    ctx.fillRect(start * pxPerMx, zToY(-1.9), 3 * pxPerMx, 0.13 * pxPerM);
  }
  // Rumble strip on the right shoulder
  ctx.fillStyle = "rgba(60,60,60,0.25)";
  for (let x = 0; x < W; x += 18) ctx.fillRect(x, zToY(2.05), 8, 0.35 * pxPerM);

  return toTexture(canvas, { repeat: true });
}

/** Open-country ground: straw, olive and pale green patches. */
export function createFieldTexture() {
  const S = 1024;
  const { canvas, ctx } = makeCanvas(S, S);
  const rnd = seeded(23);
  ctx.fillStyle = "#c7bc8e";
  ctx.fillRect(0, 0, S, S);
  const tones = ["#b9b17c", "#d2c697", "#a9ad78", "#c9b882", "#b5b884", "#d8cda2"];
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 60 + rnd() * 220;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = tones[Math.floor(rnd() * tones.length)];
    g.addColorStop(0, c);
    g.addColorStop(1, `${c}00`);
    ctx.fillStyle = g;
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.restore();
    }
  }
  for (let i = 0; i < 60000; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,250,230,0.06)" : "rgba(60,60,30,0.07)";
    ctx.fillRect(rnd() * S, rnd() * S, 1.5, 1.5);
  }
  return toTexture(canvas, { repeat: true });
}

/** Soft round glow for sprites. */
export function createGlowTexture() {
  const S = 128;
  const { canvas, ctx } = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.35, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return toTexture(canvas);
}

/** Survey crosshair marks for the technical stage floor, fading toward the edges. */
export function createStageGridTexture() {
  const S = 2048;
  const { canvas, ctx } = makeCanvas(S, S);
  ctx.clearRect(0, 0, S, S);
  const step = 64;
  for (let y = step / 2; y < S; y += step) {
    for (let x = step / 2; x < S; x += step) {
      const d = Math.hypot(x - S / 2, y - S / 2) / (S / 2);
      const a = Math.max(0, 1 - d * d) * 0.32;
      if (a < 0.01) continue;
      ctx.strokeStyle = `rgba(19,41,75,${a})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.lineTo(x + 7, y);
      ctx.moveTo(x, y - 7);
      ctx.lineTo(x, y + 7);
      ctx.stroke();
    }
  }
  return toTexture(canvas);
}
