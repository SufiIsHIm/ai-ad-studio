// Synthesizes the NOIR sound design to public/noir/noir-soundtrack.wav.
// Deterministic (seeded noise), no external assets. Run: node scripts/generate-noir-audio.mjs
import { writeFileSync, mkdirSync } from "node:fs";

const SR = 48000;
const DUR = 15;
const N = SR * DUR;
const TAU = Math.PI * 2;

// Cue points (seconds) — keep in sync with src/noir/shots.ts CUTS / FPS.
const CUT_MACRO = 3.0;
const CUT_GLASS = 5.0;
const CUT_SHOWCASE = 7.0;
const BRAND = 11.0;
const TAGLINE = 13.1;

let seed = 1337;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const white = () => rand() * 2 - 1;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

const dryL = new Float32Array(N);
const dryR = new Float32Array(N);
const sendL = new Float32Array(N); // → reverb
const sendR = new Float32Array(N);

const put = (i, l, r, send = 0) => {
  if (i < 0 || i >= N) return;
  dryL[i] += l;
  dryR[i] += r;
  sendL[i] += l * send;
  sendR[i] += r * send;
};

// ---------- 1. Sub drone (A1 + E2), slow chorus beating ----------
{
  const voices = [
    [55, 0.32, -0.12],
    [55.18, 0.28, 0.12],
    [82.41, 0.12, -0.3],
    [82.6, 0.1, 0.3],
    [110, 0.05, 0],
  ];
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env =
      smooth(0, 2.8, t) *
      (0.75 + 0.35 * smooth(CUT_SHOWCASE, BRAND, t)) *
      (1 - 0.35 * smooth(BRAND - 0.4, BRAND, t) * (1 - smooth(BRAND, BRAND + 1.2, t))) *
      (1 - smooth(13.6, 15, t));
    let l = 0;
    let r = 0;
    for (const [f, a, pan] of voices) {
      const s = Math.sin(TAU * f * t) * a;
      l += s * (1 - pan);
      r += s * (1 + pan);
    }
    put(i, l * env * 0.55, r * env * 0.55, 0.05);
  }
}

// ---------- 2. Dark pad: detuned saws, slowly opening low-pass ----------
{
  const chordA = [110, 130.81, 164.81, 246.94]; // Am(add9)
  const chordB = [87.31, 130.81, 174.61, 261.63]; // Fmaj7-ish for the reveal
  const phases = new Array(16).fill(0).map(() => rand());
  let lpL = 0;
  let lpR = 0;
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const mix = smooth(BRAND - 0.2, BRAND + 0.6, t);
    let l = 0;
    let r = 0;
    for (let v = 0; v < 4; v++) {
      for (let d = 0; d < 2; d++) {
        const f = (chordA[v] * (1 - mix) + chordB[v] * mix) * (d ? 1.004 : 0.996);
        const k = v * 2 + d;
        phases[k] = (phases[k] + f / SR) % 1;
        const saw = phases[k] * 2 - 1;
        if (d) r += saw;
        else l += saw;
      }
    }
    const cutoff = 180 + 1300 * smooth(0, BRAND, t) + 900 * smooth(BRAND, BRAND + 2, t);
    const a = 1 - Math.exp((-TAU * cutoff) / SR);
    lpL += a * (l - lpL);
    lpR += a * (r - lpR);
    const env = smooth(0.5, 4, t) * (1 - smooth(13.8, 15, t)) * 0.05;
    put(i, lpL * env, lpR * env, 0.35);
  }
}

// ---------- 3. Reverse whooshes into each cut (band-passed noise) ----------
const whoosh = (end, len, gain, panDir) => {
  let low = 0;
  let band = 0;
  const start = end - len;
  for (let i = Math.floor(start * SR); i < Math.floor((end + 0.25) * SR); i++) {
    const t = i / SR;
    const x = clamp01((t - start) / len);
    const f = 250 + 5200 * x * x;
    const F = 2 * Math.sin((Math.PI * f) / SR);
    const q = 0.35;
    const high = white() - low - q * band;
    band += F * high;
    low += F * band;
    const env = t < end ? Math.pow(x, 2.6) : Math.exp(-(t - end) * 22);
    const pan = (x - 0.5) * panDir;
    const s = band * env * gain;
    put(i, s * (1 - pan), s * (1 + pan), 0.45);
  }
};
whoosh(CUT_MACRO, 1.4, 0.34, 0.8);
whoosh(CUT_SHOWCASE, 1.6, 0.36, -0.8);
whoosh(BRAND, 2.0, 0.4, 0);

// ---------- 4. Bells / glass tinks (inharmonic partials) ----------
const bell = (at, f0, gain, decay, pan, partials = [1, 2.76, 5.4, 8.93, 13.34]) => {
  const amps = [1, 0.5, 0.28, 0.14, 0.07];
  for (let i = Math.floor(at * SR); i < Math.min(N, Math.floor((at + decay * 6) * SR)); i++) {
    const t = i / SR - at;
    let s = 0;
    partials.forEach((p, k) => {
      s += Math.sin(TAU * f0 * p * t + k) * amps[k] * Math.exp((-t * (1 + k * 0.9)) / decay);
    });
    const attack = Math.min(1, t * 400);
    s *= gain * attack;
    put(i, s * (1 - pan), s * (1 + pan), 0.6);
  }
};
bell(CUT_MACRO + 0.02, 1318.5, 0.05, 0.9, -0.3); // gold catches light
bell(CUT_GLASS, 2637, 0.035, 0.35, 0.35); // crystal tink on the glass close-up
bell(CUT_SHOWCASE + 0.05, 987.8, 0.04, 1.1, 0.2);
bell(TAGLINE, 880, 0.05, 1.4, -0.15);
bell(TAGLINE + 0.08, 1318.5, 0.03, 1.2, 0.25);

// ---------- 5. Brand impact: pitched sub drop + filtered noise body ----------
{
  let ph = 0;
  let lp = 0;
  for (let i = Math.floor(BRAND * SR); i < N; i++) {
    const t = i / SR - BRAND;
    const f = 38 + 52 * Math.exp(-t * 7);
    ph += f / SR;
    const sub = Math.sin(TAU * ph) * Math.exp(-t * 1.25) * 0.55;
    lp += 0.02 * (white() - lp);
    const body = lp * Math.exp(-t * 5) * 1.6;
    const s = Math.tanh((sub + body) * 1.4) * Math.min(1, t * 300);
    put(i, s, s, 0.25);
  }
}

// ---------- Reverb (Schroeder: 4 combs + 2 all-pass per side) ----------
const reverb = (input, offset) => {
  const out = new Float32Array(N);
  const combs = [1557, 1617, 1491, 1422].map((d) => d * 2 + offset);
  for (const d of combs) {
    const buf = new Float32Array(d);
    let idx = 0;
    let damp = 0;
    for (let i = 0; i < N; i++) {
      const y = buf[idx];
      damp = y * 0.6 + damp * 0.4;
      buf[idx] = input[i] + damp * 0.86;
      out[i] += y * 0.25;
      idx = (idx + 1) % d;
    }
  }
  for (const d of [556 * 2 + offset, 441 * 2 + offset]) {
    const buf = new Float32Array(d);
    let idx = 0;
    for (let i = 0; i < N; i++) {
      const b = buf[idx];
      const y = -out[i] + b;
      buf[idx] = out[i] + b * 0.5;
      out[i] = y;
      idx = (idx + 1) % d;
    }
  }
  return out;
};
const wetL = reverb(sendL, 0);
const wetR = reverb(sendR, 23);

// ---------- Master: mix, soft clip, fade, normalize to -1 dBFS ----------
const outL = new Float32Array(N);
const outR = new Float32Array(N);
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fade = smooth(0, 0.05, t) * (1 - smooth(14.85, 15, t));
  outL[i] = Math.tanh((dryL[i] + wetL[i] * 0.55) * 1.1) * fade;
  outR[i] = Math.tanh((dryR[i] + wetR[i] * 0.55) * 1.1) * fade;
  peak = Math.max(peak, Math.abs(outL[i]), Math.abs(outR[i]));
}
const norm = 0.891 / peak;

const data = Buffer.alloc(N * 4);
for (let i = 0; i < N; i++) {
  data.writeInt16LE(Math.round(outL[i] * norm * 32767), i * 4);
  data.writeInt16LE(Math.round(outR[i] * norm * 32767), i * 4 + 2);
}
const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + data.length, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(SR, 24);
header.writeUInt32LE(SR * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(data.length, 40);

mkdirSync(new URL("../public/noir/", import.meta.url), { recursive: true });
const outPath = new URL("../public/noir/noir-soundtrack.wav", import.meta.url);
writeFileSync(outPath, Buffer.concat([header, data]));
console.log(`Wrote ${outPath.pathname} (peak normalised from ${peak.toFixed(3)})`);
