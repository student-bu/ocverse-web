import React, { useLayoutEffect, useRef, useState } from "react";
import { ChevronsRight, MoonStar } from "lucide-react";
import { go, useApp } from "./Common";
import { motionQuery } from "./motion";

const lines = {
  luna: "今晚的潮汐，会送来一封信。",
  kai: "听，齿轮又开始转了。",
  mira: "只要灯还亮着，信就不会寄丢。",
  sylvia: "跟着萤火走，我带你回家。",
  aster: "星轨的尽头，藏着我们丢失的坐标。",
};
export function useCardEntry(route) {
  const lock = useRef(null);
  const [entry, set] = useState(null);
  const finish = React.useCallback(() => {
    lock.current = null;
    set(null);
  }, []);
  useLayoutEffect(() => {
    if (lock.current && route !== lock.current.hash) finish();
  }, [route, finish]);
  function enterCard(button, who) {
    if (lock.current) return;
    const source = button.closest(".tilt") || button.querySelector(".thumbHit");
    const home = button.closest(".homeView");
    if (
      home &&
      source &&
      innerWidth >= 960 &&
      !document.hidden &&
      !matchMedia(motionQuery).matches
    ) {
      const origin = source.getBoundingClientRect();
      const bounds = home.getBoundingClientRect();
      const scale = bounds.width / 1440;
      const small = source.classList.contains("thumbHit");
      const copy = home.cloneNode(true);
      copy.querySelectorAll("dialog").forEach((dialog) => dialog.remove());
      const index = [...home.querySelectorAll(".thumbHit")].indexOf(source);
      const card = small
        ? copy.querySelectorAll(".thumbHit")[index]
        : copy.querySelector(".tilt");
      const holder = card.parentElement;
      const slot = card.cloneNode(false);
      slot.style.visibility = "hidden";
      card.replaceWith(slot);
      lock.current = {
        hash: "#detail/" + who.id,
        copy,
        card,
        small,
        width: innerWidth / scale,
        height: innerHeight / scale,
        tint: holder.style.getPropertyValue("--tintColor"),
        x: (origin.left + origin.width / 2 - innerWidth / 2) / scale,
        y: (origin.top + origin.height / 2 - innerHeight / 2) / scale,
      };
      set(lock.current);
    }
    go("detail", who.id);
  }
  return { entry: entry?.hash === route ? entry : null, finish, enterCard };
}

function Dial() {
  return (
    <svg
      className="celestialDial"
      viewBox="-420 -420 840 840"
      fill="none"
      stroke="currentColor"
    >
      {[260, 310, 324, 389].map((r, i) => (
        <circle
          key={r}
          r={r}
          strokeDasharray={i === 2 ? "1 8" : undefined}
          opacity={i === 0 ? 0.25 : 0.65}
        />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <g key={i} transform={"rotate(" + 15 * i + ")"}>
          <path d="M0 -305 V-320" />
          {i % 3 === 0 && (
            <>
              <path d="M0 -404 L10 -389 L0 -374 L-10 -389 Z M0 -366 L6 -332 L0 -319 L-6 -332 Z" />
              <circle r="3" cy="-389" fill="currentColor" />
            </>
          )}
        </g>
      ))}
      <path
        opacity=".55"
        d="M0 -389L275 275L-389 0L275 -275L0 389L-275 -275L389 0L-275 275Z"
      />
    </svg>
  );
}
export function Reveal({ entry, finish }) {
  const { d, c, look } = useApp(),
    back = useRef(null),
    card = useRef(null),
    skip = useRef(null);
  useLayoutEffect(() => {
    const scenery = back.current,
      front = card.current;
    scenery.append(entry.copy);
    front.append(entry.card);
    skip.current.focus({ preventScroll: true });
    const media = matchMedia(motionQuery);
    const timer = setTimeout(finish, 1920);
    function escape(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        finish();
      }
    }
    window.addEventListener("keydown", escape, true);
    window.addEventListener("resize", finish);
    document.addEventListener("visibilitychange", finish);
    media.addEventListener("change", finish);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", escape, true);
      window.removeEventListener("resize", finish);
      document.removeEventListener("visibilitychange", finish);
      media.removeEventListener("change", finish);
      scenery.replaceChildren();
      front.replaceChildren();
    };
  }, [entry, finish]);
  const line = d.quote || lines[c.id] || d.story?.split(/[。！？\n]/)[0];
  const length = Array.from(d.name).length;
  return (
    <>
      <div
        className="revealSky"
        style={{ "--skyW": entry.width + "px", "--skyH": entry.height + "px" }}
        aria-hidden="true"
        inert
      >
        <div className="arrivalWorld" />
        <div className="previousSky" ref={back} />
        <div
          className={"charging" + (entry.small ? " thumbs smallCharge" : "")}
          ref={card}
          style={{
            "--startX": entry.x + "px",
            "--startY": entry.y + "px",
            "--tintColor": entry.tint,
          }}
        />
        <div className="impact">
          <Dial />
          <div className="burst" />
          <div className="lance" />
          <div className="shock" />
          <div className="flare" />
          {Array.from({ length: 42 }, (_, i) => (
            <i
              key={i}
              style={{
                "--angle": i * 137.51 + "deg",
                "--radius": 300 + ((i * 173) % 545) + "px",
                "--seed": ((i * 31) % 95) + "ms",
              }}
            />
          ))}
        </div>
        <div
          className="echoName"
          style={{ fontSize: Math.min(360, 1850 / length) + "px" }}
        >
          {d.name}
        </div>
        {!look.image && (
          <span className="arrivalMonogram">{Array.from(d.name)[0]}</span>
        )}
      </div>
      <div className="revealLight" aria-hidden="true" />
      <div className="nameplate" aria-hidden="true">
        <span>
          <MoonStar size={20} />
          {d.world || d.role}
        </span>
        <strong
          style={{ fontSize: Math.min(108, 600 / Math.max(1, length)) + "px" }}
        >
          {d.name}
        </strong>
        <b>{d.role}</b>
        {line && (
          <p>
            「{line.slice(0, 36)}
            {line.length > 36 ? "…" : ""}」
          </p>
        )}
      </div>
      <button className="round skipReveal" ref={skip} onClick={finish}>
        跳过 <small>SKIP</small>
        <ChevronsRight size={17} />
      </button>
    </>
  );
}
