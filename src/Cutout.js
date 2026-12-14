import { useEffect, useState } from "react";
import { hasTransparentBackground } from "./transparent";
// Local uploads may predate transparent-only figures. Never flash an opaque cover.
export function useCutout(src) {
  const local = src?.startsWith("data:");
  const [checked, set] = useState(null);
  useEffect(() => {
    if (!local) return;
    let active = true;
    hasTransparentBackground(src).then((valid) => {
      if (active) set({ src, valid });
    });
    return () => {
      active = false;
    };
  }, [src, local]);
  return local ? (checked?.src === src ? checked.valid : null) : !!src;
}
