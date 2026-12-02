import { Composition, Folder } from "remotion";
import { NoirAd } from "./noir/NoirAd";
import { DURATION, FPS } from "./noir/shots";
import { StudioCheck } from "./StudioCheck";

// Standard ad formats. Reuse these sizes for real ad compositions.
export const FORMATS = {
  landscape: { width: 1920, height: 1080 }, // YouTube, web, CTV (16:9)
  vertical: { width: 1080, height: 1920 }, // Reels, TikTok, Shorts, Stories (9:16)
  square: { width: 1080, height: 1080 }, // Feed posts (1:1)
} as const;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Ads">
        <Composition
          id="Noir-Reel"
          component={NoirAd}
          durationInFrames={DURATION}
          fps={FPS}
          {...FORMATS.vertical}
        />
      </Folder>
      <Folder name="Setup-Check">
        <Composition
          id="StudioCheck-16x9"
          component={StudioCheck}
          durationInFrames={90}
          fps={30}
          {...FORMATS.landscape}
        />
        <Composition
          id="StudioCheck-9x16"
          component={StudioCheck}
          durationInFrames={90}
          fps={30}
          {...FORMATS.vertical}
        />
        <Composition
          id="StudioCheck-1x1"
          component={StudioCheck}
          durationInFrames={90}
          fps={30}
          {...FORMATS.square}
        />
      </Folder>
    </>
  );
};
