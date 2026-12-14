import React, { useEffect, useRef, useState } from "react";
import {
  MoonStar,
  Search,
  Plus,
  ArrowLeft,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Star,
  Grid2X2,
  Folder,
  MessageCircle,
  Feather,
  Clock,
  EyeOff,
  Send,
  X,
  ImagePlus,
} from "lucide-react";
import { Art, Avatar, Arrows, Modal, Upload, useApp, go } from "./Common";
import {
  profile,
  art,
  svg,
  reply,
  changeEra,
  fields,
  stageLook,
} from "./model";
import { hasTransparentBackground } from "./transparent";
import { Thumbnail } from "./Thumbnail";
import { PortraitStage } from "./PortraitStage";
import { Reveal } from "./Reveal";
import { useCutout } from "./Cutout";
function TiltCard() {
  const { c, d, look, all, update, enterCard } = useApp(),
    ref = useRef(null);
  useEffect(() => {
    const area = ref.current,
      face = area.firstChild,
      media = matchMedia("(prefers-reduced-motion: reduce)");
    let x = 0,
      y = 0,
      u = 0,
      v = 0,
      down = null,
      drag = false,
      frame = 0,
      last = 0,
      rest;
    function draw() {
      face.style.setProperty("--x", x);
      face.style.setProperty("--y", y);
    }
    function tick(t) {
      const k = 1 - Math.exp(-Math.max(1, t - last) / 70);
      last = t;
      frame = 0;
      if (rest) {
        let p = Math.max(0, 1 - (t - rest.start) / 280);
        x = rest.x * p ** 3;
        y = rest.y * p ** 3;
        if (!p) rest = null;
      } else {
        x += (u - x) * k;
        y += (v - y) * k;
      }
      draw();
      if (rest || Math.abs(x - u) + Math.abs(y - v) > 0.0002)
        frame = requestAnimationFrame(tick);
    }
    function run() {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    function reset() {
      down = null;
      u = v = 0;
      if (media.matches) {
        x = y = 0;
        rest = null;
        draw();
        return;
      }
      rest = { x, y, start: performance.now() };
      run();
    }
    function move(e) {
      if (!e.isPrimary) return;
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6)
        drag = true;
      if (media.matches || (e.pointerType === "touch" && !down)) return;
      const r = area.getBoundingClientRect(),
        limit = (t) => Math.max(-1, Math.min(1, t));
      u = limit(((e.clientX - r.left) * 2) / r.width - 1);
      v = limit(((e.clientY - r.top) * 2) / r.height - 1);
      rest = null;
      run();
    }
    const ac = new AbortController();
    function listen(event, fn) {
      area.addEventListener(event, fn, { capture: true, signal: ac.signal });
    }
    listen("pointerdown", (e) => {
      if (e.button || !e.isPrimary) return;
      drag = false;
      down = { x: e.clientX, y: e.clientY };
      e.target.setPointerCapture(e.pointerId);
      move(e);
    });
    listen("pointermove", move);
    listen("pointerleave", () => {
      if (!down) reset();
    });
    listen("pointerup", (e) => {
      move(e);
      reset();
    });
    listen("pointercancel", () => {
      drag = true;
      reset();
    });
    listen("click", (e) => {
      if (e.detail && drag) {
        e.stopPropagation();
        e.preventDefault();
      }
      drag = false;
    });
    media.addEventListener("change", reset);
    return () => {
      ac.abort();
      cancelAnimationFrame(frame);
      media.removeEventListener("change", reset);
    };
  }, []);
  // Let the active cutout and display font decode before the reveal.
  useEffect(() => {
    if (!look.image) return;
    const image = new Image();
    image.src = look.image;
    image.decode().catch(() => {});
    document.fonts.load('108px "EB Garamond"').catch(() => {});
  }, [look.image]);
  const last = useRef({ c, look }),
    [prior, keep] = useState(null);
  React.useLayoutEffect(() => {
    const old = last.current;
    last.current = { c, look };
    if (
      old.c.id === c.id ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      keep(null);
      return;
    }
    const delta = all.indexOf(c) - all.findIndex((a) => a.id === old.c.id);
    keep({
      ...old,
      dir: (Math.abs(delta) === all.length - 1 ? -1 : 1) * Math.sign(delta),
    });
    const timer = setTimeout(() => keep(null), 260);
    return () => clearTimeout(timer);
  }, [c.id]);
  function portrait(who, style, was = false) {
    const src =
      who.id === "luna" && who.cover === art.luna ? art.close : who.cover;
    return (
      <div
        className={"cardArt" + (was ? " leaving" : prior ? " arriving" : "")}
        key={who.id}
        aria-hidden="true"
        style={{
          "--offset": (prior?.dir || 1) * 10 + "px",
          "--scene": 'url("' + style.scene + '")',
          "--hue": style.hue + "deg",
        }}
      >
        <div className="far" />
        <Art
          src={src}
          tile={who.tile}
          alt={profile(who).name}
          className="near"
        />
      </div>
    );
  }
  return (
    <div ref={ref} className="tilt">
      <div className="card">
        {prior && portrait(prior.c, prior.look, true)}
        {portrait(c, look)}
        <button
          className="enter"
          onClick={(event) => enterCard(event.currentTarget, c)}
          aria-label={"查看角色 " + d.name}
        >
          <span
            key={c.id}
            className={prior ? "cardCaption" : ""}
            title={[d.name, d.role].filter(Boolean).join(" · ")}
          >
            <b className={d.name.length > 10 ? "longName" : ""}>{d.name}</b>
            {d.role}
          </span>
          <i>
            <ArrowUpRight size={23} />
          </i>
        </button>
        <button
          className="star round"
          aria-label={c.fav ? "取消收藏" : "收藏"}
          aria-pressed={c.fav}
          onClick={() => update({ ...c, fav: !c.fav })}
        >
          <Star size={18} fill={c.fav ? "currentColor" : "none"} />
        </button>
      </div>
    </div>
  );
}
export function Home() {
  const { c, all, open, choose, cycle } = useApp(),
    [panel, set] = useState(""),
    [query, search] = useState(""),
    [only, filter] = useState(false);
  function show(name) {
    set(name);
    search("");
    filter(false);
  }
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("搜索角色");
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const list = all.filter((r) => {
    let a = profile(r);
    return (
      (!only || r.fav) &&
      [a.name, a.role, a.world]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  const i = all.indexOf(c),
    max = Math.max(0, all.length - 9);
  const [start, scroll] = useState(() => Math.min(max, Math.max(0, i - 4)));
  React.useLayoutEffect(() => {
    scroll((s) => (i < s ? i : i >= s + 9 ? i - 8 : s));
  }, [i]);
  return (
    <main className="homeView">
      <Scene kind="homeBg" />
      <img className="ambient" src={svg.ambient} alt="" />
      <nav>
        <strong>
          <MoonStar size={32} /> OCverse
        </strong>
        <button className="find" onClick={() => show("搜索角色")}>
          <Search size={18} />
          <span>搜索角色</span>
          <small>{/Mac/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</small>
        </button>
        <button className="new" onClick={() => open("create")}>
          <Plus size={18} />
          新建角色
        </button>
        <button
          className="account"
          aria-label="本地资料"
          onClick={() => show("我的空间")}
        >
          W
        </button>
      </nav>
      <section className="hero">
        <TiltCard />
        <Arrows onMove={cycle} />
      </section>
      <section className="shelf">
        <div className="line">
          <h3>
            我的角色 <small>{all.length}</small>
          </h3>
          <button onClick={() => show("全部角色")}>
            <Grid2X2 size={16} />
            查看全部
          </button>
        </div>
        {max > 0 && (
          <div className="railNav">
            <button
              className="round"
              disabled={!start}
              aria-label="向前浏览角色"
              onClick={() => scroll(Math.max(0, start - 8))}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              className="round"
              disabled={start === max}
              aria-label="向后浏览角色"
              onClick={() => scroll(Math.min(max, start + 8))}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        )}
        <div className="thumbs">
          {all.slice(start, start + 9).map((x) => (
            <Thumbnail key={x.id} who={x} />
          ))}
        </div>
      </section>
      {panel && (
        <Modal title={panel} close={() => set("")} wide={panel !== "我的空间"}>
          {panel === "产品优化记录" ? (
            <div className="updates">
              <small>2026.12.14　 ·　桌面版 v0.1.3</small>
              <h3>角色登场与灵感融合</h3>
              <p>
                <b>把片段写进角色经历</b>
                　双击画布添加便签，也可以拖入或粘贴图片。点击「融合至设定」查看预览，勾选要写入的内容。
              </p>
              <p>
                <b>从卡片走进场景</b>
                　悬停缩略卡查看称号，点击主卡观看登场。按 Esc
                可跳过。立绘下方可以重播动作、切换原画，也可以点胶片图标分别添加出场和待机视频。
              </p>
              <p>
                <b>五位角色，二十张设定图</b>
                　打开角色档案，从立绘、表情、服装和侧颜四个角度认识他们。你上传的图片仍在原处。
              </p>
              <p>
                <b>写到一半，随时回来</b>
                　设定和灵感在本标签页自动暂存。两个标签页同时修改同一项内容时，会保留冲突副本。
              </p>
              <p>
                <b>更快找到角色</b>
                　主卡平滑切换，头像保持原位。还没上传封面的角色，也有自己的星图。
              </p>
              <p>
                <b>看清每一套造型</b>
                　角色立绘独立于背景，换装时场景和色调一起切换。看完大图，回到之前的分类。
              </p>
              <p>
                <b>从灵感到故事</b>
                　归档后可直达新段落。对话时能看见刚发的话和角色的回应状态。
              </p>
              <button className="btn" onClick={() => show("我的空间")}>
                返回我的空间
              </button>
            </div>
          ) : panel === "我的空间" ? (
            <>
              <p>本机角色库 · {all.length} 位角色</p>
              <button
                className="btn full"
                onClick={() => {
                  show("我的收藏");
                  filter(true);
                }}
              >
                <Star size={16} />
                我的收藏 · {all.filter((x) => x.fav).length}
              </button>
              <button
                className="btn full release"
                onClick={() => show("产品优化记录")}
              >
                <Clock size={16} />
                产品优化记录 <small>v0.1.3</small>
              </button>
              <p className="sub">
                数据保存在当前浏览器，清除站点数据会移除本地记录。请及时导出重要设定。
              </p>
            </>
          ) : (
            <>
              <div className="line searchLine">
                <input
                  autoFocus
                  placeholder="输入角色名、称号或世界观"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing &&
                      list.length
                    )
                      choose(list[0], { enter: true });
                  }}
                />
                <button
                  className={"btn " + (only ? "primary" : "")}
                  aria-pressed={only}
                  onClick={() => filter(!only)}
                >
                  <Star size={16} />
                  收藏
                </button>
              </div>
              <div className="results">
                {list.map((x) => (
                  <button key={x.id} onClick={() => choose(x, { enter: true })}>
                    <Avatar who={x} />
                    <span>
                      {profile(x).name}
                      <small>{profile(x).role}</small>
                    </span>
                  </button>
                ))}
              </div>
              {!list.length && <p>未找到角色，试试其他名字或筛选条件。</p>}
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
// Keep the last decoded layer underneath the next until its transition finishes.
function Scene({ kind }) {
  const { look } = useApp();
  const last = useRef(look),
    [behind, keep] = useState(null);
  const same = (l, r) => l.scene === r.scene && l.hue === r.hue;
  React.useLayoutEffect(() => {
    const old = last.current;
    last.current = look;
    if (
      same(old, look) ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      keep(null);
      return;
    }
    keep(old);
    const timer = setTimeout(() => keep(null), 440);
    return () => clearTimeout(timer);
  }, [look.scene, look.hue]);
  return (
    <>
      {behind && (
        <div
          className={
            kind + " behind" + (behind.fit === "bust" ? " closeScene" : "")
          }
          style={{
            "--scene": 'url("' + behind.scene + '")',
            "--hue": behind.hue + "deg",
          }}
        />
      )}
      <div
        className={kind + (look.fit === "bust" ? " closeScene" : "")}
        key={look.title + look.hue + look.scene.slice(-30)}
      />
    </>
  );
}
// Old uploads may be opaque covers. Check those before showing any pixels on stage.
function Figure({ look, name, leaving, reframing }) {
  const src = look.image;
  const valid = useCutout(src);
  if (!valid) {
    if (leaving || valid === null) return null;
    return (
      <span className="figureHint">
        {src ? "这张图带有背景，请在档案中添加透明立绘" : "尚未添加透明立绘"}
      </span>
    );
  }
  return (
    <img
      src={src}
      draggable={false}
      alt={name}
      aria-hidden={leaving}
      style={{ "--focus": (look.focus ?? 20) + "%" }}
      className={
        "actor " +
        look.fit +
        (leaving ? " fading" : "") +
        (reframing ? " reframe" : "")
      }
    />
  );
}
function Character() {
  const { look, d } = useApp();
  const last = useRef(look),
    [old, previous] = useState(null),
    [reframing, reframe] = useState(false);
  React.useLayoutEffect(() => {
    const entry = last.current;
    last.current = look;
    if (
      entry === look ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      previous(null);
      reframe(false);
      return;
    }
    reframe(entry.fit !== look.fit);
    previous(entry);
    const timer = setTimeout(() => previous(null), 310);
    return () => clearTimeout(timer);
  }, [look]);

  const actor = (l, prev) => (
    <Figure
      key={prev ? "previous" : l.title + d.name + l.image?.slice(-45)}
      look={l}
      name={d.name}
      leaving={prev}
      reframing={reframing}
    />
  );
  return (
    <>
      {old && actor(old, true)}
      {actor(look, false)}
    </>
  );
}
function Magic({ ideas = false }) {
  const { open, c } = useApp(),
    count = c.ideas.filter((z) => !z.archived).length;
  return (
    <button
      className={"magic " + (ideas ? "pink" : "")}
      onClick={() => open(ideas ? "ideas" : "chat")}
    >
      <img className="glow" src={ideas ? svg.pink : svg.blue} alt="" />
      <img className="light" src={ideas ? svg.warm : svg.light} alt="" />
      <i>
        <img src={ideas ? svg.orb2 : svg.orb} alt="" />
        {ideas ? <Feather /> : <MessageCircle />}
        <em>✦</em>
      </i>
      {ideas ? "灵感库" : "AI 对话"}
      {ideas && count > 0 && <small>{count}</small>}
      <ArrowUpRight size={21} />
    </button>
  );
}
function LookForm({ close }) {
  const { c, look, update, toast } = useApp(),
    [imageError, setError] = useState(""),
    [value, set] = useState({
      ...look,
      video: undefined,
      introVideoUrl: undefined,
      idleVideoUrl: undefined,
      title: "",
      image: null,
      tile: null,
      fit: "full",
      focus: 20,
    });
  return (
    <Modal title="添加立绘" close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!value.image || !value.title.trim())
            return toast("请上传立绘并填写名称");
          const first = !look.image && c.looks.length === 1;
          const next = {
            ...c,
            cover: c.cover || value.image,
            looks: first ? [value] : [...c.looks, value],
          };
          if (!(await update(changeEra(next, { look: next.looks.length - 1 }))))
            return;
          close();
        }}
      >
        <label>
          服装或形态名称
          <input
            required
            maxLength={18}
            placeholder="例如 远航礼服"
            value={value.title}
            onChange={(e) => set({ ...value, title: e.target.value })}
          />
        </label>
        <div className="line">
          <Upload
            onChange={async (image) => {
              if (!(await hasTransparentBackground(image))) {
                setError(
                  "这张图没有可用的透明背景。请上传已抠图的 PNG、WebP 或 AVIF，原图可用作封面。",
                );
                return;
              }
              setError("");
              set((old) => ({ ...old, image }));
            }}
          >
            {value.image ? "重新选择立绘" : "上传透明立绘"}
          </Upload>
          <Upload
            onChange={(scene) => set((old) => ({ ...old, scene, hue: 0 }))}
          >
            更换场景
          </Upload>
        </div>
        {imageError && <small role="alert">{imageError}</small>}
        <div
          className="sample"
          style={{ backgroundImage: "url(" + value.scene + ")" }}
        >
          {value.image && (
            <img
              className={value.fit}
              style={{ objectPosition: "50% " + value.focus + "%" }}
              src={value.image}
              alt="立绘预览"
            />
          )}
        </div>
        {value.fit !== "full" && (
          <label className="line">
            取景位置
            <input
              aria-label="取景位置"
              type="range"
              min="0"
              max="100"
              value={value.focus}
              onChange={(e) => set({ ...value, focus: Number(e.target.value) })}
            />
          </label>
        )}
        <div className="line">
          <label>
            主题色
            <input
              type="color"
              value={value.tone}
              onChange={(e) => set({ ...value, tone: e.target.value })}
            />
          </label>
          <label>
            构图
            <select
              value={value.fit}
              onChange={(e) => set({ ...value, fit: e.target.value })}
            >
              <option value="full">全身</option>
              <option value="bust">半身</option>
              <option value="photo">肖像</option>
            </select>
          </label>
          <button
            className="btn primary"
            disabled={!value.image || !value.title.trim()}
          >
            保存并切换
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Detail() {
  const { c, d, era, look, open, friends, choose, cycle, arg, entry, finish } =
      useApp(),
    [add, setAdd] = useState(false),
    [picker, pick] = useState(false);
  const archiveField = arg?.startsWith("read-") ? arg.slice(5) : "";
  const [reading, read] = useState("");
  const field =
    reading ||
    (["story", "personality", "appearance"].includes(archiveField)
      ? archiveField
      : "");
  const closeReader = () => {
    read("");
    if (archiveField) location.replace("#detail/" + c.id);
  };
  const previous = era.versions[1]?.data[field] || "";
  const highlight =
    field &&
    field === archiveField &&
    d[field].startsWith(previous) &&
    d[field].length > previous.length;
  const multi = c.looks.length > 1;
  const persona = d.personality.split(/[，。\n、,]/).filter(Boolean),
    looks =
      d.appearance === profileLuna
        ? ["银色长发", "浅紫瞳", "月纹深蓝斗篷"]
        : d.appearance.split(/[，。\n、,]/).filter(Boolean);
  const group =
    friends.length > 3
      ? [c, ...friends.filter((v) => v !== c)].slice(0, 3)
      : friends;
  const edit = (k) => open("edit", k);
  return (
    <main className={"detailView" + (entry ? " revealing" : "")}>
      <div className="stage" inert={!!entry}>
        <Scene kind="scenery" />
        <div className="veil" />
        <img className="orbit" src={svg.orbit} alt="" />
        <img className="orbit inner" src={svg.orbit2} alt="" />
        {[
          [55, 173],
          [97, 134],
          [529, 112],
          [585, 170],
          [634, 246],
        ].map(([left, top], i) => (
          <span
            key={i}
            className="spark"
            style={{ left, top, fontSize: [18, 12, 13, 11, 27][i] }}
          >
            ✦
          </span>
        ))}
        <img className="shade" src={svg.shade} alt="" />
        <PortraitStage entering={!!entry}>
          <Character />
        </PortraitStage>
        <button className="round return" onClick={() => open("home")}>
          <ArrowLeft size={18} />
          我的角色
        </button>
        <div className="costume">
          {multi && (
            <button
              className="round"
              aria-label="上一套"
              onClick={() => cycle(-1)}
            >
              <ArrowLeft size={18} />
            </button>
          )}
          {multi ? (
            <button onClick={() => pick(true)} title="查看全部形象">
              {look.title}{" "}
              <small>
                {era.look + 1} / {c.looks.length}
              </small>
            </button>
          ) : (
            look.image && <span>{look.title}</span>
          )}
          {multi && (
            <button
              className="round"
              aria-label="下一套"
              onClick={() => cycle(1)}
            >
              <ArrowRight size={18} />
            </button>
          )}
          <button
            className={multi ? "round addLook" : "btn firstLook"}
            onClick={() => setAdd(true)}
            aria-label="添加立绘"
          >
            <Plus size={16} />
            {!multi && (look.image ? "添加立绘" : "添加第一张立绘")}
          </button>
        </div>
      </div>
      <section className="bento" inert={!!entry}>
        <div className="line peers">
          <button onClick={() => open("world")}>
            <Folder size={18} />
            {d.world}
          </button>
          <div>
            {group.map((r) => (
              <button
                key={r.id}
                aria-label={profile(r).name}
                onClick={() =>
                  r !== c ? choose(r, { enter: true }) : open("world")
                }
              >
                {c === r && <img src={svg.ring} className="ring" alt="" />}
                <Avatar who={r} />
              </button>
            ))}
          </div>
        </div>
        <div
          className={
            "line title" +
            (d.name.length > 10 || d.role.length > 12 ? " stacked" : "")
          }
        >
          <h1
            title={d.name}
            style={{
              fontSize: d.name.length > 11 ? 34 : d.name.length > 6 ? 49 : 70,
            }}
          >
            {d.name}
          </h1>
          {d.role && <span title={d.role}>✦ {d.role}</span>}
          <button onClick={() => open("eras")}>
            <img src={svg.active} alt="" />
            {era.label}
            <ChevronDown size={16} />
          </button>
        </div>
        <div className="magicRow">
          <Magic />
          <Magic ideas />
        </div>
        <div className="traits">
          <button className="age" onClick={() => edit("age")}>
            <small>年龄</small>
            <div>
              <b style={{ fontSize: d.age.length > 3 ? 28 : 54 }}>
                {d.age || "—"}
              </b>{" "}
              岁
            </div>
          </button>
          <button
            className="personality"
            onClick={() =>
              d.personality ? read("personality") : edit("personality")
            }
          >
            <small>性格</small>
            {persona[0]?.length > 7 ? (
              <span className="traitSummary">{d.personality}</span>
            ) : (
              <>
                <strong>{persona[0] || "待填写"}</strong>
                <span>{persona.slice(1).join("，")}</span>
              </>
            )}
          </button>
          <button
            className="appearance"
            onClick={() =>
              d.appearance ? read("appearance") : edit("appearance")
            }
          >
            <Art src={c.id === "luna" ? art.eye : c.cover} tile={c.tile} />
            <small>外貌</small>
            {(looks.length ? looks : ["待填写"]).slice(0, 3).map((v, i) => (
              <span key={i}>{v}</span>
            ))}
          </button>
          <button
            className="story"
            onClick={() => (d.story ? read("story") : edit("story"))}
          >
            <div className="storyCover" />
            <h3>角色经历 {d.story && <small>阅读全文 ↗</small>}</h3>
            <p>{d.story || "记录角色的第一段经历…"}</p>
          </button>
        </div>
        <div className="pictures">
          <button className="line" onClick={() => open("gallery")}>
            <h3>
              角色设定图 <small>{String(c.pics.length).padStart(2, "0")}</small>
            </h3>
            <span>
              查看全部 <ChevronRight size={16} />
            </span>
          </button>
          <div>
            {c.pics.slice(0, 4).map((p, i) => (
              <button key={p.id} onClick={() => open("view", String(i))}>
                <Art src={p.src} alt={p.tag} className={"pic" + i} />
              </button>
            ))}
            {c.pics.length < 4 && (
              <button className="uploadTile" onClick={() => open("gallery")}>
                <ImagePlus />
              </button>
            )}
          </div>
        </div>
        <div className="actions">
          {[
            ["edit", "编辑设定"],
            ["export", "导出档案"],
            ["history", "修改历史"],
            ["share", "分享"],
          ].map(([k, v]) => (
            <button
              key={k}
              className={k === "edit" ? "primary" : ""}
              onClick={() => open(k)}
            >
              <img alt="" src={svg[k]} />
              {v}
            </button>
          ))}
        </div>
      </section>
      {entry && <Reveal entry={entry} finish={finish} />}
      {field && (
        <Modal wide title={fields[field]} close={closeReader}>
          <div className="line">
            <small>
              {d.name}　·　{era.label}
            </small>
            <button
              className="btn"
              onClick={() => {
                read("");
                edit(field);
              }}
            >
              编辑{fields[field]}
            </button>
          </div>
          <div className="reading">
            {highlight ? (
              <>
                {previous}
                <mark
                  ref={(el) => {
                    if (el)
                      requestAnimationFrame(() =>
                        el.scrollIntoView({ block: "nearest" }),
                      );
                  }}
                >
                  {d[field].slice(previous.length)}
                </mark>
              </>
            ) : (
              d[field]
            )}
          </div>
        </Modal>
      )}
      {picker && (
        <Modal title="选择形象" close={() => pick(false)}>
          <div className="looks">
            {c.looks.map((l, i) => (
              <button
                key={i}
                aria-pressed={era.look === i}
                onClick={() => {
                  pick(false);
                  choose(c, { outfit: i });
                }}
              >
                <Art src={stageLook(l).image} alt={l.title} />
                {l.title}
              </button>
            ))}
          </div>
        </Modal>
      )}
      {add && <LookForm close={() => setAdd(false)} />}
    </main>
  );
}
const profileLuna = "银色长发，浅紫色眼睛，常披一件绣着月纹的深蓝斗篷。";
export function Chat() {
  const { d, c, update, open } = useApp(),
    [hidden, hide] = useState(false),
    [history, show] = useState(false),
    [closing, setClosing] = useState(false),
    [echo, setEcho] = useState(""),
    [text, set] = useState(c.draft),
    [busy, wait] = useState(false);
  const historyButton = useRef(null),
    replyTimer = useRef(null),
    echoTimer = useRef(null),
    exitTimer = useRef(null);
  useEffect(
    () => () => {
      [replyTimer, echoTimer, exitTimer].forEach((ref) =>
        clearTimeout(ref.current),
      );
    },
    [],
  );
  function dismiss() {
    if (closing) return;
    setClosing(true);
    exitTimer.current = setTimeout(
      () => {
        show(false);
        setClosing(false);
        requestAnimationFrame(() => historyButton.current?.focus());
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 160,
    );
  }
  const messages = c.chat,
    last = messages.at(-1),
    end = useRef(null),
    button = useRef(null);
  const draft = useRef(text),
    current = useRef(c);
  current.current = c;
  draft.current = text;
  useEffect(
    () => () => {
      let ch = current.current;
      if (ch.draft !== draft.current) update({ ...ch, draft: draft.current });
    },
    [],
  );
  useEffect(() => {
    const fn = () => {
      if (draft.current !== current.current.draft)
        update({ ...current.current, draft: draft.current });
    };
    const t = setTimeout(fn, 400);
    addEventListener("pagehide", fn);
    return () => {
      clearTimeout(t);
      removeEventListener("pagehide", fn);
    };
  }, [text]);
  useEffect(() => {
    if (history) end.current?.scrollIntoView({ block: "end" });
  }, [history, messages]);
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") {
        if (history) dismiss();
        else if (hidden) {
          hide(false);
          requestAnimationFrame(() => button.current?.focus());
        } else open("detail");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [history, hidden, closing]);
  function send(e) {
    e.preventDefault();
    let content = text.trim();
    if (!content || busy) return;
    let ans = reply(d, content, Math.floor(messages.length / 2));
    set("");
    draft.current = "";
    update({
      ...c,
      draft: "",
      chat: [
        ...messages,
        { me: true, text: content },
        { me: false, text: ans },
      ],
    });
    wait(true);
    clearTimeout(echoTimer.current);
    setEcho(content);
    replyTimer.current = setTimeout(() => wait(false), 650);
    echoTimer.current = setTimeout(() => setEcho(""), 4200);
  }
  return (
    <main className={"chatView " + (hidden ? "quiet" : "")}>
      <div className="backscene" />
      <Character />
      <div className="controls" inert={hidden || history}>
        <header className="line">
          <button className="round" onClick={() => open("detail")}>
            <ArrowLeft size={18} />
            返回档案
          </button>
          <div>
            <button
              ref={historyButton}
              className="round"
              onClick={() => show(true)}
            >
              <Clock size={18} />
              对话记录
            </button>
            <button className="round" ref={button} onClick={() => hide(true)}>
              <EyeOff size={18} />
              隐藏界面
            </button>
          </div>
        </header>
        <section>
          {echo && (
            <div className="echo" key={messages.length} title={echo}>
              我　·　{echo}
            </div>
          )}
          <h2>
            {d.name} <small>本地模拟</small>
          </h2>
          <p key={messages.length} aria-live="polite">
            {busy ? (
              <span className="thinking">
                正在回应
                <i />
                <i />
                <i />
              </span>
            ) : (
              last?.text || "你好，我是" + d.name + "。今天想聊什么？"
            )}
          </p>
          <form onSubmit={send}>
            <input
              aria-label="回复"
              value={text}
              maxLength={1500}
              onChange={(e) => set(e.target.value)}
              placeholder={"回复 " + d.name + "…"}
            />
            <button
              disabled={!text.trim() || busy}
              className="round"
              aria-label="发送"
            >
              <Send size={21} />
            </button>
          </form>
        </section>
      </div>
      {hidden && (
        <button
          className="restore"
          aria-label="恢复界面"
          onClick={() => hide(false)}
        />
      )}
      {history && (
        <div
          className={"scrim" + (closing ? " closing" : "")}
          onClick={dismiss}
        >
          <aside
            role="dialog"
            aria-label="对话记录"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="line">
              <h2>对话记录</h2>
              <button
                className="round"
                autoFocus
                onClick={dismiss}
                aria-label="关闭"
              >
                <X />
              </button>
            </div>
            <div className="logs">
              {messages.map((msg, i) => (
                <div key={i} className={msg.me ? "me" : ""}>
                  <small>{msg.me ? "我" : d.name}</small>
                  <p>{msg.text}</p>
                </div>
              ))}
              {!messages.length && <p>还没有对话记录</p>}
              <div ref={end} />
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
