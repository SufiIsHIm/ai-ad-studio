import { ThreeCanvas } from "@remotion/three";
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import { SERIF, useBrandFonts } from "./fonts";
import { Scene } from "./Scene";
import { getDipToBlack } from "./shots";

// Animated film grain. Seeded by frame so every render is identical.
const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: 0.16 }}>
      <svg width="100%" height="100%">
        <filter id="noir-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves={2}
            seed={frame % 97}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#noir-grain)" />
      </svg>
    </AbsoluteFill>
  );
};

export const NoirAd: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const fontsReady = useBrandFonts();

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {fontsReady ? (
        <ThreeCanvas
          width={width}
          height={height}
          shadows
          dpr={1}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            preserveDrawingBuffer: true,
          }}
          camera={{ fov: 30, position: [0, 1, 7] }}
        >
          <Scene />
        </ThreeCanvas>
      ) : null}

      {/* Warm grade + vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 75% 60% at 50% 48%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.55) 80%, rgba(0,0,0,0.9) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          backgroundColor: "#3a2408",
          mixBlendMode: "soft-light",
          opacity: 0.35,
        }}
      />
      <Grain />

      {/* ---------- Brand end card (0:11 – 0:15) ---------- */}
      <AbsoluteFill style={{ alignItems: "center", fontFamily: SERIF }}>
        <Interactive.Div
          name="Wordmark"
          style={{
            position: "absolute",
            top: 400,
            color: "#e6c98f",
            fontSize: 210,
            fontWeight: 300,
            fontFamily: SERIF,
            textIndent: interpolate(frame, [345, 420], [130, 88], {
              easing: Easing.bezier(0.2, 0, 0, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            letterSpacing: interpolate(frame, [345, 420], [130, 88], {
              easing: Easing.bezier(0.2, 0, 0, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            opacity: interpolate(frame, [345, 385], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            filter: `blur(${interpolate(frame, [345, 395], [14, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}px)`,
            textShadow: "0 0 40px rgba(201,160,82,0.35)",
          }}
        >
          NOIR
        </Interactive.Div>
        <Interactive.Div
          name="Hairline"
          style={{
            position: "absolute",
            top: 655,
            height: 2,
            width: interpolate(frame, [372, 408], [0, 220], {
              easing: Easing.bezier(0.2, 0, 0, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            backgroundColor: "#c9a052",
            opacity: 0.85,
          }}
        />
        <Interactive.Div
          name="Tagline"
          style={{
            position: "absolute",
            top: 695,
            color: "#efe3cc",
            fontSize: 58,
            fontWeight: 300,
            fontFamily: SERIF,
            fontStyle: "normal",
            letterSpacing: "0.04em",
            opacity: interpolate(frame, [392, 425], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            translate: interpolate(frame, [392, 430], ["0px 18px", "0px 0px"], {
              easing: Easing.bezier(0.2, 0, 0, 1),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          Presence. Without permission.
        </Interactive.Div>
      </AbsoluteFill>

      {/* Dips that hide hard cuts + opening fade from black */}
      <AbsoluteFill
        style={{
          backgroundColor: "#000",
          opacity: Math.max(
            getDipToBlack(frame),
            interpolate(frame, [0, 0.4 * fps], [1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          ),
        }}
      />

      <Audio src={staticFile("noir/noir-soundtrack.wav")} name="Sound design" />
    </AbsoluteFill>
  );
};
