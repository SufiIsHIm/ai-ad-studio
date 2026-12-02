import "@fontsource/montserrat/400.css";
import "@fontsource/montserrat/800.css";
import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import data from "./flow-shots.json";

// Edit for the Dolce & Gabbana "The One" spec ad. Shots come from Google
// Flow (see flow-shots.json). Until a shot's `file` is set, a placeholder
// card shows its timing and prompt, so the cut works as an animatic now.

export const DG_FPS = 30;
export const DG_DURATION = Math.round(data.format.totalSeconds * DG_FPS);

type Shot = Omit<(typeof data.shots)[number], "file"> & { file: string | null };
const SHOTS = data.shots as Shot[];

const FONT = '"Montserrat", Helvetica, Arial, sans-serif';
const WHIP_FRAMES = 5;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Placeholder: React.FC<{ shot: Shot }> = ({ shot }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        background:
          "radial-gradient(ellipse at 50% 40%, #4a2a10 0%, #1a0e06 55%, #080402 100%)",
        padding: 110,
        justifyContent: "flex-end",
        paddingBottom: 300,
        fontFamily: FONT,
        color: "#f3e3c8",
      }}
    >
      <div style={{ fontSize: 34, letterSpacing: "0.3em", color: "#d9a35a" }}>
        SHOT {String(shot.id).padStart(2, "0")} · {shot.editIn.toFixed(2)}s–
        {shot.editOut.toFixed(2)}s
      </div>
      <div
        style={{
          fontSize: 70,
          fontWeight: 800,
          marginTop: 24,
          lineHeight: 1.1,
        }}
      >
        {shot.name}
      </div>
      <div
        style={{ fontSize: 34, marginTop: 36, lineHeight: 1.45, opacity: 0.85 }}
      >
        {shot.originalTwist}
      </div>
      <div style={{ fontSize: 28, marginTop: 36, opacity: 0.6 }}>
        Camera: {shot.camera} · Out: {shot.transitionOut}
      </div>
      <div
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          bottom: 160,
          height: 6,
          backgroundColor: "rgba(255,255,255,0.15)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${(frame / durationInFrames) * 100}%`,
            backgroundColor: "#d9a35a",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: 110,
          bottom: 190,
          fontSize: 26,
          opacity: 0.5,
        }}
      >
        Add public/dg-the-one/shot-{String(shot.id).padStart(2, "0")}.mp4 and
        set "file" in flow-shots.json
      </div>
    </AbsoluteFill>
  );
};

// One shot, with whip-blur in/out where the edit calls for it.
const ShotLayer: React.FC<{ shot: Shot; prev?: Shot }> = ({ shot, prev }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();

  const whipOut =
    shot.transitionOut === "whip"
      ? interpolate(
          frame,
          [durationInFrames - WHIP_FRAMES, durationInFrames],
          [0, 1],
          { ...clamp, easing: Easing.in(Easing.cubic) },
        )
      : 0;
  const whipIn =
    prev?.transitionOut === "whip"
      ? interpolate(frame, [0, WHIP_FRAMES], [1, 0], {
          ...clamp,
          easing: Easing.out(Easing.cubic),
        })
      : 0;
  const fadeOut =
    shot.transitionOut === "fadeToBlack"
      ? interpolate(
          frame,
          [durationInFrames - 6, durationInFrames],
          [0, 1],
          clamp,
        )
      : 0;
  const fadeIn =
    prev?.transitionOut === "fadeToBlack"
      ? interpolate(frame, [0, 10], [1, 0], clamp)
      : 0;

  const shift = (whipIn - whipOut) * width * 0.35;
  const blur = Math.max(whipIn, whipOut) * 40;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <AbsoluteFill
        style={{
          transform: `translateX(${shift}px) scale(${1 + blur / 400})`,
          filter: `blur(${blur}px)`,
        }}
      >
        {shot.file ? (
          <Video
            src={staticFile(shot.file)}
            trimBefore={Math.round(shot.trimFromSeconds * DG_FPS)}
            muted
            objectFit="cover"
            style={{ width: "100%", height: "100%" }}
          />
        ) : (
          <Placeholder shot={shot} />
        )}
      </AbsoluteFill>
      <AbsoluteFill
        style={{ backgroundColor: "#000", opacity: Math.max(fadeIn, fadeOut) }}
      />
    </AbsoluteFill>
  );
};

const captionStyle: React.CSSProperties = {
  position: "absolute",
  left: 80,
  right: 80,
  textAlign: "center",
  color: "#ffffff",
  fontFamily: FONT,
  fontWeight: 800,
  whiteSpace: "pre-line",
  textShadow: "0 4px 24px rgba(0,0,0,0.55)",
};

export const TheOneSpec: React.FC = () => {
  const frame = useCurrentFrame();
  const f = (s: number) => Math.round(s * DG_FPS);
  const shots = SHOTS;
  const { overlays } = data;
  const last = shots[shots.length - 1];

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {shots.map((shot, i) => (
        <Sequence
          key={shot.id}
          name={`Shot ${shot.id}: ${shot.name}`}
          from={f(shot.editIn)}
          durationInFrames={f(shot.editOut) - f(shot.editIn)}
        >
          <ShotLayer shot={shot} prev={shots[i - 1]} />
        </Sequence>
      ))}

      {/* Hook caption over shot 1 */}
      <Sequence name="Hook caption" durationInFrames={f(shots[0].editOut)}>
        <Interactive.Div
          name="Hook"
          style={{ ...captionStyle, top: 760, fontSize: 52, lineHeight: 1.15 }}
        >
          {overlays.hook}
        </Interactive.Div>
      </Sequence>

      {/* DAY N over shot 2 */}
      <Sequence
        name="Day counter"
        from={f(shots[1].editIn)}
        durationInFrames={f(shots[1].editOut) - f(shots[1].editIn)}
      >
        <Interactive.Div
          name="Day"
          style={{ ...captionStyle, top: 820, fontSize: 120 }}
        >
          {overlays.day}
        </Interactive.Div>
      </Sequence>

      {/* Credit + disclaimer over the final reveal */}
      <Sequence
        name="Credit"
        from={f(last.editIn) + 12}
        durationInFrames={f(last.editOut) - f(last.editIn) - 12}
      >
        <Interactive.Div
          name="Credit"
          style={{ ...captionStyle, top: 720, fontSize: 50, lineHeight: 1.15 }}
        >
          {overlays.credit}
        </Interactive.Div>
        <Interactive.Div
          name="Disclaimer"
          style={{
            ...captionStyle,
            top: 1640,
            fontSize: 24,
            fontWeight: 400,
            opacity: 0.7,
          }}
        >
          {overlays.disclaimer}
        </Interactive.Div>
      </Sequence>

      {/* Subtle frame-accurate flash on the objectWipe cuts */}
      <AbsoluteFill
        style={{
          backgroundColor: "#fff4e0",
          pointerEvents: "none",
          opacity: Math.max(
            0,
            ...shots
              .filter((s) => s.transitionOut === "objectWipe")
              .map((s) =>
                interpolate(
                  frame,
                  [f(s.editOut) - 1, f(s.editOut), f(s.editOut) + 3],
                  [0, 0.18, 0],
                  clamp,
                ),
              ),
          ),
        }}
      />
    </AbsoluteFill>
  );
};
