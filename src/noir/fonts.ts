import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/montserrat/300.css";
import "@fontsource/montserrat/400.css";
import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";

export const SERIF = '"Cormorant Garamond", Georgia, serif';
export const SANS = '"Montserrat", Helvetica, Arial, sans-serif';

// Blocks rendering until the brand fonts are loaded (used by HTML text
// and by the canvas-drawn engraving on the bottle).
export const useBrandFonts = () => {
  const [handle] = useState(() => delayRender("Loading NOIR fonts"));
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([
      document.fonts.load(`300 100px ${SERIF}`),
      document.fonts.load(`500 100px ${SERIF}`),
      document.fonts.load(`300 40px ${SANS}`),
      document.fonts.load(`400 40px ${SANS}`),
    ])
      .then(() => {
        setReady(true);
        continueRender(handle);
      })
      .catch((err) => {
        console.error(err);
        continueRender(handle);
      });
  }, [handle]);

  return ready;
};
