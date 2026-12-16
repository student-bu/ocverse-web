import React, { useEffect, useRef, useState } from "react";
import { poses, holds } from "./frameSets";

// All five transparent drawings share a foot anchor. Switch only after
// decoding the set so a slow connection cannot leave a partial performance.
export function StopMotion({ base, running, entering, onFailed, serial }) {
  const root = useRef(null),
    [ready, loaded] = useState(false),
    [step, advance] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const images = Array.from(root.current.querySelectorAll("img"));
    Promise.all(images.map((img) => img.decode())).then(
      () => {
        if (!cancelled) loaded(true);
      },
      () => {
        if (!cancelled) onFailed();
      },
    );
    return () => {
      cancelled = true;
    };
  }, [base]);
  React.useLayoutEffect(() => {
    advance(0);
  }, [serial]);
  useEffect(() => {
    if (!ready || !running) return;
    const timer = setTimeout(
      () => advance((step + 1) % poses.length),
      holds[step],
    );
    return () => clearTimeout(timer);
  }, [step, running, ready, serial]);
  return (
    <div
      ref={root}
      className={
        "performance stopMotion" +
        (ready ? " playing" : "") +
        (!running ? " suspended" : "")
      }
      data-phase={
        entering ? "landing" : step === poses.length - 1 ? "idle" : "intro"
      }
      data-pose={poses[step]}
      aria-hidden="true"
    >
      {Array.from({ length: 5 }, (_, i) => (
        <img
          key={i}
          src={base + "pose-" + (i + 1) + ".webp"}
          alt=""
          draggable={false}
          className="actor full"
          style={{
            visibility: ready && poses[step] === i + 1 ? "visible" : "hidden",
          }}
        />
      ))}
    </div>
  );
}
