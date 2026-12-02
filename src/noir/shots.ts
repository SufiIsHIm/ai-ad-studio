import { Easing, interpolate } from "remotion";

// NOIR — shot list. All timings in frames at 30 fps (450 frames = 15 s).
export const FPS = 30;
export const DURATION = 450;

export const CUTS = {
  macroCap: 90, // 0:03 — reveal → close-ups
  glassFace: 150, // 0:05 — cap macro → glass face
  showcase: 210, // 0:07 — close-ups → atmospheric showcase
  brand: 330, // 0:11 — brand reveal (continuous move, no cut)
} as const;

type Vec3 = [number, number, number];

export type Shot = {
  position: Vec3;
  target: Vec3;
  fov: number;
};

const ease = Easing.bezier(0.45, 0, 0.2, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const progress = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, to], [0, 1], { ...clamp, easing: ease });

// Tiny, smooth "operator" drift so locked shots never feel computer-perfect.
const drift = (frame: number, amount: number): Vec3 => [
  Math.sin(frame * 0.031) * amount +
    Math.sin(frame * 0.017 + 1.3) * amount * 0.6,
  Math.sin(frame * 0.023 + 0.7) * amount * 0.7,
  0,
];

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

export const getShot = (frame: number): Shot => {
  // 1. Spotlight reveal: slow push-in, low and frontal.
  if (frame < CUTS.macroCap) {
    const t = progress(frame, 0, CUTS.macroCap);
    return {
      position: add(
        lerp3([0, 0.9, 11.2], [0, 1.05, 9.2], t),
        drift(frame, 0.01),
      ),
      target: lerp3([0, 1.25, 0], [0, 1.3, 0], t),
      fov: 30,
    };
  }
  // 2a. Macro on the gold cap & collar, slow lateral slide.
  if (frame < CUTS.glassFace) {
    const t = progress(frame, CUTS.macroCap, CUTS.glassFace);
    return {
      position: add(
        lerp3([1.25, 2.45, 2.55], [0.45, 2.3, 2.85], t),
        drift(frame, 0.004),
      ),
      target: lerp3([0.05, 1.98, 0], [-0.02, 1.95, 0], t),
      fov: 24,
    };
  }
  // 2b. Grazing low angle across the glass face and engraving.
  if (frame < CUTS.showcase) {
    const t = progress(frame, CUTS.glassFace, CUTS.showcase);
    return {
      position: add(
        lerp3([-1.45, 0.62, 1.75], [-0.55, 0.78, 2.15], t),
        drift(frame, 0.004),
      ),
      target: lerp3([0.05, 0.98, 0], [0.0, 1.0, 0], t),
      fov: 26,
    };
  }
  // 3 → 4. Orbit through the haze, then one continuous rise & pull-back
  // into the brand end card (bottle settles in the lower half of frame).
  const orbitT = progress(frame, CUTS.showcase, CUTS.brand + 10);
  const angle = interpolate(orbitT, [0, 1], [-0.75, 0]);
  const radius = interpolate(orbitT, [0, 1], [6.4, 8.0]);
  const orbitPos: Vec3 = [
    Math.sin(angle) * radius,
    interpolate(orbitT, [0, 1], [0.7, 1.4]),
    Math.cos(angle) * radius,
  ];
  const orbitTarget: Vec3 = [0, interpolate(orbitT, [0, 1], [1.15, 1.4]), 0];

  const endT = progress(frame, CUTS.brand - 10, DURATION - 20);
  return {
    position: add(lerp3(orbitPos, [0, 1.7, 14], endT), drift(frame, 0.008)),
    target: lerp3(orbitTarget, [0, 2.3, 0], endT),
    fov: interpolate(endT, [0, 1], [28, 30]),
  };
};

// How "lit" the set is (0 = black stage, 1 = full key light).
export const getLightLevel = (frame: number) => {
  const reveal = interpolate(frame, [6, 78], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.6, 0, 0.4, 1),
  });
  // Brief breath-in of darkness before the brand reveal, then full glow.
  const brandDip = interpolate(
    frame,
    [CUTS.brand - 12, CUTS.brand + 4, CUTS.brand + 40],
    [1, 0.55, 1.1],
    clamp,
  );
  return reveal * brandDip;
};

// Black dips that hide the hard camera cuts.
export const getDipToBlack = (frame: number) => {
  const dip = (at: number, half: number) =>
    interpolate(frame, [at - half, at, at + half], [0, 1, 0], clamp);
  return Math.max(
    dip(CUTS.macroCap, 7),
    dip(CUTS.showcase, 8),
    dip(CUTS.glassFace, 3),
  );
};
