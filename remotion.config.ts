/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Claude Code cloud sessions cannot reach remotion.media, where Remotion
// downloads Chrome Headless Shell. They ship a preinstalled one, so use it
// when present. Elsewhere (your own machine), Remotion downloads its own.
const CLOUD_HEADLESS_SHELL = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(CLOUD_HEADLESS_SHELL)) {
  Config.setBrowserExecutable(CLOUD_HEADLESS_SHELL);
}
