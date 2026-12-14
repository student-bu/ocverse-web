import { useEffect, useState } from "react";
export const motionQuery = "(prefers-reduced-motion: reduce)";
export function useReducedMotion() {
  const [reduced, set] = useState(() => matchMedia(motionQuery).matches);
  useEffect(() => {
    const media = matchMedia(motionQuery),
      sync = () => set(media.matches);
    media.addEventListener("change", sync);
    sync();
    return () => media.removeEventListener("change", sync);
  }, []);
  return reduced;
}
export function useVisible() {
  const [visible, set] = useState(() => !document.hidden);
  useEffect(() => {
    const sync = () => set(!document.hidden);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  return visible;
}
