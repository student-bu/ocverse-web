import React, { useState, useEffect, useRef } from "react";
import { ArrowUpRight, Folder, Star } from "lucide-react";
import { useApp } from "./Common";
import { useCutout } from "./Cutout";
import { angles, wrap, dragSteps, drawing, rotationSet } from "./showcase";

const stars = [
  [475, 242, 13],
  [568, 174, 10],
  [909, 243, 16],
  [1008, 373, 10],
  [527, 477, 9],
  [940, 526, 11],
  [802, 136, 7],
];
export const Moonlight = React.memo(function Moonlight() {
  return (
    <div className="moonlight" aria-hidden="true">
      <img src="/art/stage/dusk.svg" alt="" />
      <img src="/art/stage/halo.svg" alt="" />
      {Array.from({ length: 43 }, (_, i) => (
        <img
          key={i}
          alt=""
          src={"/art/stage/dust-" + (3 + (i % 12)) + ".svg"}
          style={{
            left: 378 + ((181 * i) % 702),
            top: 113 + ((147 * i) % 496),
            width: [1.4, 1.3, 2.6, 1.8][i % 4],
          }}
        />
      ))}
      {stars.map(([left, top, fontSize]) => (
        <span key={left} style={{ left, top, fontSize }}>
          ✦
        </span>
      ))}
    </div>
  );
});

export function Plinth({ index = 0 }) {
  const rad = (index * Math.PI) / 4;
  return (
    <div className="moonStand" aria-hidden="true">
      <img src="/art/stage/dial.svg" alt="" />
      <i
        style={{
          transform:
            "translate(" +
            215 * Math.sin(rad) +
            "px," +
            38 * Math.cos(rad) +
            "px)",
        }}
      />
    </div>
  );
}
function RotationArt({ set, index, look }) {
  const valid = useCutout(look.image);
  const [shown, show] = useState(0);
  const [missing, failed] = useState(false);
  const frames = React.useMemo(() => {
    if (!set) return null;
    const images = new Map();
    return (i, priority) => {
      let img = images.get(i);
      if (!img || (img.complete && !img.naturalWidth)) {
        img = new Image();
        img.fetchPriority = priority;
        img.src = drawing(set, i).src;
        images.set(i, img);
      }
      if (priority === "high") img.fetchPriority = priority;
      return img.decode();
    };
  }, [set]);

  useEffect(() => {
    if (!frames) return;
    let active = true;
    // Warm only this outfit. Let the two closest angles load first.
    async function preload() {
      for (const pair of [[1, 7], [2, 6], [3, 5], [4]]) {
        if (!active) return;
        await Promise.allSettled(pair.map((i) => frames(i, "low")));
      }
    }
    frames(0, "high").then(preload, preload);
    return () => {
      active = false;
    };
  }, [frames]);

  useEffect(() => {
    if (!frames) return;
    let active = true;
    // While dragging, keep the previous decoded pose until the latest one is ready.
    frames(index, "high").then(
      () => {
        if (!active) return;
        show(index);
        failed(false);
      },
      () => {
        if (active) failed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [frames, index]);

  if (set && !missing) {
    const frame = drawing(set, shown);
    return (
      <img
        className="turnDrawing"
        draggable="false"
        fetchPriority="high"
        src={frame.src}
        alt=""
        style={{
          height: frame.height,
          top: frame.top,
          transform: frame.reverse ? "scaleX(-1)" : undefined,
        }}
      />
    );
  }
  return (
    <>
      {valid ? (
        <img draggable="false" fetchPriority="high" src={look.image} alt="" />
      ) : (
        valid === false && <span>进入档案添加透明立绘</span>
      )}
      {missing && <small role="status">转身素材暂时未能加载</small>}
    </>
  );
}

export function TurnStage() {
  const { c, d, open, update, look } = useApp();
  const set = rotationSet(c.id, look);
  const [index, turn] = useState(0);
  const drag = useRef(null);
  function move(e) {
    const p = drag.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    if (Math.abs(dx) > 5) p.moved = true;
    const step = dragSteps(dx, p.width);
    turn(wrap(p.start + step));
  }
  function end(e) {
    const p = drag.current;
    if (!p || p.id !== e.pointerId) return;
    move(e);
    if (!p.moved) turn(wrap(p.start + (p.right ? 1 : -1)));
    drag.current = null;
  }
  function keyboard(e) {
    const next = {
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: 0,
      End: 7,
    }[e.key];
    if (next != null) {
      e.preventDefault();
      turn(wrap(next));
    }
  }
  return (
    <>
      <Plinth index={index} />
      <section className="identity" aria-label="当前角色">
        <button className="worldLink" onClick={() => open("world")}>
          <Folder size={18} />
          <span>{d.world || "未设置世界观"}</span>
        </button>
        <h1
          title={d.name}
          style={{
            fontSize: Math.min(
              112,
              Math.max(
                28,
                544 / Math.max(1, d.name.replace(/[^\x00-\xff]/g, "xx").length),
              ),
            ),
          }}
        >
          {d.name}
        </h1>
        <p title={d.role}>{d.role}</p>
        <div>
          <button className="primary" onClick={() => open()}>
            进入档案
            <ArrowUpRight size={20} />
          </button>
          <button
            aria-pressed={c.fav}
            aria-label={c.fav ? "取消收藏" : "收藏"}
            onClick={() => update({ ...c, fav: !c.fav })}
          >
            <Star size={20} fill={c.fav ? "currentColor" : "none"} />
          </button>
        </div>
      </section>
      <button
        className="turnFigure"
        aria-label={"查看角色 " + d.name}
        onClick={() => open()}
      >
        <RotationArt set={set} index={index} look={look} />
      </button>
      {set && (
        <>
          <button
            className="dragStand"
            aria-label={
              "旋转底座，当前 " + index * 45 + "°，使用左右方向键调整"
            }
            onKeyDown={keyboard}
            onPointerDown={(e) => {
              if (e.button !== 0 || !e.isPrimary) return;
              const el = e.currentTarget,
                r = el.getBoundingClientRect();
              el.setPointerCapture(e.pointerId);
              drag.current = {
                x: e.clientX,
                id: e.pointerId,
                width: r.width,
                start: index,
                moved: false,
                right: e.clientX >= r.left + r.width / 2,
              };
            }}
            onPointerMove={move}
            onPointerUp={end}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
            onClick={(e) => {
              if (e.detail === 0) turn(wrap(index + 1));
            }}
          >
            <span>
              <img src="/art/stage/drag.svg" alt="" />
              360° 旋转　·　每次拖动 45°
            </span>
          </button>
          <div className="angleRail" role="group" aria-label="观察角度">
            {angles.map((label, i) => (
              <button
                key={label}
                aria-pressed={index === i}
                aria-label={label + " " + i * 45 + "°"}
                onClick={() => turn(i)}
              >
                <span>{index === i ? label : ""}</span>
                {i * 45}°<i />
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
