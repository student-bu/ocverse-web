import { Review } from "./Review";
import React, { useState, useRef, useLayoutEffect } from "react";
import { Check, Sparkles, ArrowRight } from "lucide-react";
import { Modal, go, useApp } from "./Common";
import { profile, period, fields } from "./model";
import { topics, addition, kept, fuseInto } from "./boardModel";
import { motionQuery } from "./motion";

// Cross the current viewport, including panned or offscreen notes. Measure once
// before writing any keyframes. Transforms on cards are in board coordinates.
function flight(dx, dy, scale, index) {
  const dist = Math.max(1, Math.hypot(dx, dy)),
    bend = Math.min(178, dist * 0.4) * (index % 2 ? -1 : 1);
  return Array.from({ length: 25 }, (_, i) => {
    const t = i / 24,
      p = t * t,
      arc = bend * 4 * p * (1 - p);
    return {
      transform:
        "translate3d(" +
        (p * dx - (arc * dy) / dist) / scale +
        "px," +
        (p * dy + (arc * dx) / dist) / scale +
        "px,0) rotate(" +
        p * 22 +
        "deg) scale(" +
        (1 - p * 0.99) +
        ")",
      opacity: Math.min(1, 5 * (1 - p)),
      offset: t,
    };
  });
}
export function FusionShow({ area, items, scale, done, cancel }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const media = matchMedia(motionQuery),
      el = ref.current,
      orb = el.querySelector(".orb");
    if (media.matches || !el.animate) {
      done();
      return;
    }
    const areaRect = el.getBoundingClientRect(),
      cx = areaRect.left + areaRect.width / 2,
      cy = areaRect.top + areaRect.height / 2;
    const motes = el.querySelectorAll(".mote"),
      waves = el.querySelectorAll(".surge");
    const entries = [...area.current.querySelectorAll(".thought")]
      .filter((n) => items.some((i) => i.id === n.dataset.id))
      .map((card) => ({ card, r: card.getBoundingClientRect() }));
    const animations = [];
    function play(node, frames, duration, delay = 0, easing = "linear") {
      const a = node.animate(frames, { duration, delay, fill: "both", easing });
      animations.push(a);
      return a;
    }
    play(el.querySelector(".dimmer"), [{ opacity: 0 }, { opacity: 1 }], 380);
    const beats = [{ transform: "scale(.07)", opacity: 0, offset: 0 }];
    const burstAt = 1150 + 55 * entries.length;
    beats.push({ transform: "scale(.92)", opacity: 1, offset: 410 / burstAt });
    entries.forEach(({ card, r }, i) => {
      const delay = 390 + 55 * i;
      const dx = cx - r.left - r.width / 2,
        dy = cy - r.top - r.height / 2;
      play(card, flight(dx, dy, scale, i), 670, delay);
      const streak = motes[i];
      const fromX = -dx,
        fromY = -dy;
      const frames = flight(dx, dy, 1, i).map((f, j) => ({
        ...f,
        transform:
          "translate(" +
          fromX +
          "px," +
          fromY +
          "px) " +
          f.transform.split(" rotate")[0] +
          " scale(" +
          j / 9 +
          ")",
        opacity: j === 24 ? 0 : Math.min(1, j / 10),
      }));
      play(streak, frames, 670, delay);
      play(
        waves[i],
        [
          { opacity: 0, transform: "scale(.68)" },
          { opacity: 0.48, offset: 0.18 },
          {
            opacity: 0,
            transform: "scale(" + (1.45 + (0.52 * i) / entries.length) + ")",
          },
        ],
        370,
        delay + 630,
        "ease-out",
      );
      const power = 1 + ((i + 1) * 0.34) / entries.length;
      beats.push(
        {
          transform: "scale(" + (power + 0.085) + ")",
          opacity: 1,
          offset: (delay + 650) / burstAt,
        },
        {
          transform: "scale(" + power + ")",
          opacity: 1,
          offset: (delay + 692) / burstAt,
        },
      );
    });
    beats.push({ transform: "scale(1.34)", opacity: 1, offset: 1 });
    play(orb, beats, burstAt);
    play(
      el.querySelector(".orbCore"),
      [{ opacity: 0.53 }, { opacity: 1 }],
      burstAt - 500,
      500,
    );
    play(
      el.querySelector(".collapse"),
      [
        { transform: "scale(1)" },
        { transform: "scale(.44)", opacity: 1, offset: 0.61 },
        { transform: "scale(2)", opacity: 0 },
      ],
      355,
      burstAt,
      "ease-in",
    );
    play(
      el.querySelector(".ripple"),
      [
        { transform: "scale(.16)", opacity: 0 },
        { opacity: 0.96, offset: 0.2 },
        { transform: "scale(5.5)", opacity: 0 },
      ],
      680,
      burstAt + 220,
      "ease-out",
    );
    const last = play(
      el.querySelector(".crystal"),
      [
        { transform: "translateY(30px) scale(.44)", opacity: 0 },
        { transform: "translateY(-4px) scale(1.04)", opacity: 1, offset: 0.46 },
        { transform: "none", opacity: 1 },
      ],
      740,
      burstAt + 365,
      "ease-out",
    );
    last.onfinish = done;
    function keys(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancel();
      }
    }
    window.addEventListener("keydown", keys, true);
    media.addEventListener("change", done);
    return () => {
      last.onfinish = null;
      animations.forEach((a) => a.cancel());
      window.removeEventListener("keydown", keys, true);
      media.removeEventListener("change", done);
    };
  }, []);
  return (
    <div className="fusionShow" ref={ref} role="status">
      <div className="dimmer" />
      {items.map((item) => (
        <React.Fragment key={item.id}>
          <i className="mote" style={{ color: item.color }} />
          <i className="surge" style={{ color: item.color }} />
        </React.Fragment>
      ))}
      <div className="collapse">
        <div className="orb">
          <div className="orbCore" />
          <span className="sigils">
            {Array.from({ length: 16 }, (_, i) => (
              <b
                key={i}
                style={{
                  transform: "rotate(" + i * 22.5 + "deg) translateY(-114px)",
                }}
              >
                {["✧", "⋄", "·", "✶"][i % 4]}
              </b>
            ))}
          </span>
          <i />
          <i />
          <i />
          <strong>✦</strong>
        </div>
      </div>
      <div className="ripple" />
      <div className="crystal">
        <Sparkles size={31} />
        设定结晶<small>{items.length} 条灵感 · 待确认</small>
      </div>
      <button className="round cancelFusion" onClick={cancel}>
        退回画布
      </button>
    </div>
  );
}

export function FusionPreview({ items, cancel, complete }) {
  const { c, toast } = useApp();
  const [review, inspect] = useState(false),
    [rows, set] = useState(items),
    [busy, save] = useState(false);
  const lock = useRef(false);
  const choices = useRef({});
  const person = c,
    data = profile(person);
  const chosen = kept(rows),
    affected = [
      ...new Set(chosen.filter((i) => i.text.trim()).map((i) => topics[i.tag])),
    ];

  const images = chosen.filter((i) => i.src);
  function change(id, patch) {
    set((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  }
  async function confirm(grant, result, decisions) {
    if (lock.current || !chosen.length) return;
    lock.current = true;
    save(true);
    if (
      await complete(fuseInto(person, chosen, grant, result, decisions), chosen)
    ) {
      toast("已写入 " + data.name + " · " + period(person).label, () =>
        affected.length
          ? go("detail", person.id, "read-" + affected[0])
          : go("gallery", person.id),
      );
    } else {
      lock.current = false;
      save(false);
      return false;
    }
  }
  if (review)
    return (
      <Review
        cache={choices}
        c={person}
        data={profile(fuseInto(person, chosen))}
        origin={"灵感融合 · " + chosen.length + " 条素材"}
        close={() => inspect(false)}
        done={confirm}
        extra={
          images.length ? (
            <small>同时关联 {images.length} 张设定图</small>
          ) : null
        }
      />
    );
  return (
    <Modal
      wide
      title="融合结果预览"
      close={() => {
        if (!lock.current) cancel();
      }}
    >
      <div className="diffBody">
        <div className="line">
          <strong>
            写入 {data.name} · {period(c).label}
          </strong>
          <small>
            已选 {chosen.length} / {rows.length}
          </small>
        </div>
        <div className="diffList">
          {rows.map((r, i) => (
            <section
              key={r.id}
              className={"diffRow" + (!r.keep ? " excluded" : "")}
            >
              <input
                type="checkbox"
                aria-label={"保留第 " + (i + 1) + " 条"}
                checked={r.keep}
                disabled={busy}
                onChange={(e) => change(r.id, { keep: e.target.checked })}
              />
              {r.src && <img src={r.src} alt={r.title || "关联设定图"} />}
              <div>
                <div className="diffMeta">
                  <select
                    value={r.tag}
                    aria-label="设定标签"
                    disabled={busy}
                    onChange={(e) => change(r.id, { tag: e.target.value })}
                  >
                    {Object.keys(topics).map((tag) => (
                      <option key={tag}>{tag}</option>
                    ))}
                  </select>
                  <ArrowRight size={13} />
                  {r.text.trim() && fields[topics[r.tag]]}
                  {r.src &&
                    (person.pics.some((p) => p.src === r.src)
                      ? " · 关联已有图"
                      : " ＋ 设定图")}
                </div>
                <details>
                  <summary>来源 · {r.title || "画布便签"}</summary>
                  <p>
                    {c.ideas.find((a) => a.id === r.source)?.content ||
                      items[i].text}
                  </p>
                </details>
                <textarea
                  value={r.text}
                  disabled={busy}
                  placeholder={r.src ? "为图片添加说明" : "填写设定"}
                  aria-label={"修改第 " + (i + 1) + " 条"}
                  onChange={(e) => change(r.id, { text: e.target.value })}
                />
              </div>
            </section>
          ))}
          <h3>写入后 · 保留原文并追加</h3>
          {affected.map((field) => (
            <section className="fieldDiff" key={field}>
              <b>{fields[field]}</b>
              <p>{data[field] || "暂无内容"}</p>
              {chosen
                .filter((n) => topics[n.tag] === field && n.text.trim())
                .map((n) => (
                  <div key={n.id}>＋ {addition(n)}</div>
                ))}
            </section>
          ))}
          {images.length > 0 && (
            <div className="assetDiff">
              关联图片 {images.length} 张
              {images.map((n) => (
                <img key={n.id} src={n.src} alt={n.text} />
              ))}
            </div>
          )}
          <small>
            保留原素材。下一步核对冲突、预览完整改动，再决定是否让角色知情。
          </small>
        </div>
        <footer className="line">
          <button className="btn" disabled={busy} onClick={cancel}>
            取消，返回编辑
          </button>
          <button
            className="btn primary"
            disabled={busy || !chosen.length}
            onClick={() => inspect(true)}
          >
            <Check size={16} />
            核对设定改动
          </button>
        </footer>
      </div>
    </Modal>
  );
}
