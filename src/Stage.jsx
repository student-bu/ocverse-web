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
import { profile, art, svg, reply, changeEra } from "./model";
function TiltCard() {
  const { c, d, look, update, open } = useApp(),
    ref = useRef();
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
  let portrait = c.id === "luna" && c.cover === art.luna ? art.close : c.cover;
  return (
    <div ref={ref} className="tilt">
      <div className="card">
        <div className="far" />
        <Art src={portrait} tile={c.tile} alt={d.name} className="near" />
        <button
          className="enter"
          onClick={() => open("detail")}
          aria-label={"查看角色 " + d.name}
        >
          <span>
            <b>{d.name}</b>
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
  useEffect(() => {
    document
      .querySelector(".thumbs .selected")
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [c.id]);
  const i = all.indexOf(c),
    start = Math.max(0, Math.min(i - 4, all.length - 9));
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
          <small>⌘ K</small>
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
        <TiltCard key={c.id} />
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
        <div className="thumbs">
          {all.slice(start, start + 9).map((x) => (
            <button
              key={x.id}
              className={x === c ? "selected" : ""}
              onClick={() => (x === c ? open("detail") : choose(x))}
              onDoubleClick={() => choose(x, { enter: true })}
            >
              <Avatar who={x} />
              <span>{profile(x).name}</span>
            </button>
          ))}
        </div>
      </section>
      {panel && (
        <Modal title={panel} close={() => set("")} wide={panel !== "我的空间"}>
          {panel === "我的空间" ? (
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
          className={kind + " behind"}
          style={{
            "--scene": 'url("' + behind.scene + '")',
            "--hue": behind.hue + "deg",
          }}
        />
      )}
      <div
        className={kind}
        key={look.title + look.hue + look.scene.slice(-30)}
      />
    </>
  );
}
function Character() {
  const { look, d } = useApp();
  const last = useRef(look),
    [old, previous] = useState(null);
  React.useLayoutEffect(() => {
    const entry = last.current;
    last.current = look;
    if (
      entry === look ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    previous(entry);
    const timer = setTimeout(() => previous(null), 310);
    return () => clearTimeout(timer);
  }, [look]);
  const actor = (l, prev) => (
    <div
      key={prev ? "previous" : l.title + d.name + l.image?.slice(-45)}
      className={"actor " + l.fit + (prev ? " fading" : "")}
      aria-hidden={prev}
    >
      <Art className="figure" src={l.image} tile={l.tile} alt={d.name} />
    </div>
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
  const { c, look, update, era, toast } = useApp(),
    [value, set] = useState({
      ...look,
      title: "",
      image: null,
      tile: null,
      fit: "full",
    });
  return (
    <Modal title="添加立绘" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!value.image || !value.title.trim())
            return toast("请上传立绘并填写名称");
          let next = { ...c, looks: [...c.looks, value] };
          update(changeEra(next, { look: c.looks.length }));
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
          <Upload onChange={(image) => set({ ...value, image })}>
            {value.image ? "重新选择立绘" : "上传透明立绘"}
          </Upload>
          <Upload onChange={(scene) => set({ ...value, scene, hue: 0 })}>
            更换场景
          </Upload>
        </div>
        <div
          className="sample"
          style={{ backgroundImage: "url(" + value.scene + ")" }}
        >
          {value.image && <img src={value.image} alt="立绘预览" />}
        </div>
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
          <button className="btn primary">保存并切换</button>
        </div>
      </form>
    </Modal>
  );
}
export function Detail() {
  const { c, d, era, look, open, friends, choose, cycle } = useApp(),
    [add, setAdd] = useState(false);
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
    <main className="detailView">
      <div className="stage">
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
        <Character />
        <button className="round return" onClick={() => open("home")}>
          <ArrowLeft size={18} />
          我的角色
        </button>
        <div className="costume">
          <button
            className="round"
            aria-label="上一套"
            onClick={() => (c.looks.length > 1 ? cycle(-1) : setAdd(true))}
          >
            <ArrowLeft size={18} />
          </button>
          <button title="添加立绘" onClick={() => setAdd(true)}>
            {look.title}
          </button>
          <button
            className="round"
            aria-label="下一套"
            onClick={() => (c.looks.length > 1 ? cycle(1) : setAdd(true))}
          >
            <ArrowRight size={18} />
          </button>
          <button
            className="round addLook"
            onClick={() => setAdd(true)}
            aria-label="添加立绘"
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
      <section className="bento">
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
        <div className="line title">
          <h1
            style={{
              fontSize: d.name.length > 11 ? 32 : d.name.length > 6 ? 49 : 70,
            }}
          >
            {d.name}
          </h1>
          <span>✦ {d.role}</span>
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
          <button className="personality" onClick={() => edit("personality")}>
            <small>性格</small>
            <strong>{persona[0] || "待填写"}</strong>
            <span>{persona.slice(1).join("，")}</span>
          </button>
          <button className="appearance" onClick={() => edit("appearance")}>
            <Art src={c.id === "luna" ? art.eye : c.cover} tile={c.tile} />
            <small>外貌</small>
            {(looks.length ? looks : ["待填写"]).slice(0, 3).map((v, i) => (
              <span key={i}>{v}</span>
            ))}
          </button>
          <button className="story" onClick={() => edit("story")}>
            <div className="storyCover" />
            <h3>角色经历</h3>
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
      {add && <LookForm close={() => setAdd(false)} />}
    </main>
  );
}
const profileLuna = "银色长发，浅紫色眼睛，常披一件绣着月纹的深蓝斗篷。";
export function Chat() {
  const { d, c, update, open } = useApp(),
    [hidden, hide] = useState(false),
    [history, show] = useState(false),
    [text, set] = useState(c.draft),
    [busy, wait] = useState(false);
  const messages = c.chat,
    last = messages.at(-1),
    end = useRef(),
    button = useRef();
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
        if (history) show(false);
        else if (hidden) {
          hide(false);
          requestAnimationFrame(() => button.current?.focus());
        } else open("detail");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [history, hidden]);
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
    setTimeout(() => wait(false), 530);
  }
  return (
    <main className={"chatView " + (hidden ? "quiet" : "")}>
      <div className="backscene" />
      <Character chat />
      <div className="controls" inert={hidden || history}>
        <header className="line">
          <button className="round" onClick={() => open("detail")}>
            <ArrowLeft size={18} />
            返回档案
          </button>
          <div>
            <button className="round" onClick={() => show(true)}>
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
          <h2>
            {d.name} <small>本地模拟</small>
          </h2>
          <p key={messages.length} aria-live="polite">
            {busy
              ? "…"
              : last?.text || "你好，我是" + d.name + "。今天想聊什么？"}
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
        <div className="scrim" onClick={() => show(false)}>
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
                onClick={() => show(false)}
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
