import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

// A minimal composition used only to verify the toolchain works
// (Studio preview + headless render). Not an advertisement.
export const StudioCheck: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0b0b12",
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Inter, Helvetica, Arial, sans-serif",
      }}
    >
      <Interactive.Div
        name="Title"
        style={{
          color: "#ffffff",
          fontSize: 96,
          fontWeight: 800,
          textAlign: "center",
          opacity: interpolate(frame, [0, 1 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          scale: interpolate(frame, [0, 1 * fps], [0.8, 1], {
            easing: Easing.spring({ damping: 200 }),
            output: "perceptual-scale",
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        AI Ad Studio
      </Interactive.Div>
      <Interactive.Div
        name="Subtitle"
        style={{
          color: "#8b8bff",
          fontSize: 48,
          marginTop: 24,
          opacity: interpolate(frame, [fps / 2, 1.5 * fps], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        Remotion is working
      </Interactive.Div>
    </AbsoluteFill>
  );
};
