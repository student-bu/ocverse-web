import React, { useRef } from "react";
import { Avatar, useApp } from "./Common";
import { period, profile, stageLook } from "./model";
import { motionQuery } from "./motion";
import { useCutout } from "./Cutout";

export function Thumbnail({ who }) {
  const { c, choose, enterCard } = useApp();
  const data = profile(who),
    look = stageLook(who.looks[period(who).look] || who.looks[0]);
  const layer = useCutout(look.image) && look.scene;
  const frame = useRef(0);
  const selected = c.id === who.id;
  function reset() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }
  React.useEffect(() => reset, []);
  function move(e) {
    if (e.pointerType === "touch" || matchMedia(motionQuery).matches) return;
    const { currentTarget: button, clientX, clientY } = e;
    reset();
    frame.current = requestAnimationFrame(() => {
      const r = button.firstElementChild.getBoundingClientRect();
      const unit = (v) => Math.max(-1, Math.min(1, v * 2 - 1));
      button.style.setProperty(
        "--mx",
        String(unit((clientX - r.left) / r.width)),
      );
      button.style.setProperty(
        "--my",
        String(unit((clientY - r.top) / r.height)),
      );
      frame.current = 0;
    });
  }
  function leave(e) {
    reset();
    e.currentTarget.style.removeProperty("--mx");
    e.currentTarget.style.removeProperty("--my");
  }
  const summary = data.role || data.world || data.personality;
  return (
    <button
      className={"thumbButton" + (selected ? " selected" : "")}
      aria-label={[data.name, summary].filter(Boolean).join(" · ")}
      aria-pressed={selected}
      style={{ "--tintColor": look.tone }}
      onPointerMove={move}
      onPointerEnter={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
      onClick={(e) =>
        selected ? enterCard(e.currentTarget, who) : choose(who)
      }
      onDoubleClick={(e) => enterCard(e.currentTarget, who)}
    >
      <span className="thumbHit">
        <span className={"thumbFace" + (layer ? " layered" : "")}>
          {layer && (
            <span
              aria-hidden="true"
              className="thumbScene"
              style={{
                backgroundImage: 'url("' + look.scene + '")',
                filter: "hue-rotate(" + look.hue + "deg) blur(1.2px)",
              }}
            />
          )}
          <Avatar who={who} />
          {layer && (
            <span aria-hidden="true" className="thumbSubject">
              <img
                decoding="async"
                src={look.image}
                alt=""
                draggable={false}
                className={look.fit}
              />
            </span>
          )}
          <span className="thumbSheen" />
          <span className="thumbDust" aria-hidden="true">
            ✦
          </span>
        </span>
      </span>
      {summary && (
        <span className="thumbSummary" aria-hidden="true">
          {summary}
        </span>
      )}
      <span>{data.name}</span>
    </button>
  );
}
