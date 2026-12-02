# AI Ad Studio

Programmatic video ads built with [Remotion](https://www.remotion.dev) (v4.0.548, React 19, TypeScript).

## Project layout

| Path | Purpose |
| --- | --- |
| `src/index.ts` | Registers the root |
| `src/Root.tsx` | All compositions + shared ad `FORMATS` (16:9, 9:16, 1:1) |
| `src/StudioCheck.tsx` | Toolchain smoke test (not an ad) |
| `remotion.config.ts` | CLI config (uses the preinstalled Chrome in Claude Code cloud) |
| `.claude/skills/` | Official Remotion agent skills (`npx skills add remotion-dev/skills`) |
| `public/` | Static assets (logos, product shots, music) → `staticFile("logo.png")` |
| `out/` | Rendered videos (git-ignored) |

## Setup

```bash
npm install
npm run lint        # eslint + tsc
```

## Preview

```bash
npm run dev         # opens Remotion Studio at http://localhost:3000
npm run studio      # same, without opening a browser (headless / cloud)
```

Open `http://localhost:3000/<CompositionId>` to jump to a composition.

## Export

```bash
npx remotion render <CompositionId> out/<name>.mp4             # H.264 MP4
npx remotion render <CompositionId> out/<name>.webm --codec=vp8
npx remotion render <CompositionId> out/<name>.mp4 --props='{"title":"Hi"}'
npx remotion still  <CompositionId> out/poster.png --frame=60  # thumbnail
npm run render:check                                           # smoke test, all 3 formats
```

You can also render from the Studio UI with the **Render** button.

## Claude Code cloud notes

`remotion.media` (Remotion's Chrome Headless Shell download host) is blocked by the
default cloud network policy. `remotion.config.ts` therefore uses the preinstalled
`/opt/pw-browsers/chromium_headless_shell` when it exists. On any other machine
Remotion downloads its own browser automatically.
