import { MemoryPanel, Correction } from "./Companion";
import { room, setRoom, missing, answer, required, sectionsFor } from "./lore";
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
import { Art, Avatar, Modal, Upload, useApp, read } from "./Common";
import {
  profile,
  art,
  svg,
  uid,
  changeEra,
  fields,
  stageLook,
  visibleCharacters,
} from "./model";
import { hasTransparentBackground } from "./transparent";
import { Plinth, Moonlight, TurnStage } from "./TurnStage";
import { wardrobe, skinFor } from "./showcase";
import { Thumbnail } from "./Thumbnail";
import { Reveal } from "./Reveal";
import { PortraitStage } from "./PortraitStage";
import { useCutout } from "./Cutout";
function Navigation({ children = undefined }) {
  const { all, open, choose, page } = useApp(),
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
  return (
    <>
      <nav>
        <strong>
          <MoonStar size={32} /> OCverse
        </strong>
        {page === "detail" && (
          <button className="returnShelf" onClick={() => open("home")}>
            <ArrowLeft size={18} />
            我的角色
          </button>
        )}
        <button className="btn loreNavBtn" onClick={() => open("knowledge")}>
          <Folder size={17} />
          设定资料库 <small>2.0</small>
        </button>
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
      {children?.(show)}{" "}
      {panel && (
        <Modal title={panel} close={() => set("")} wide={panel !== "我的空间"}>
          {panel === "产品优化记录" ? (
            <div className="updates">
              <small>2026.12.23　 ·　2.0 本地体验</small>
              <h3>设定资料库与角色记忆</h3>
              <p>
                导入示例资料，确认可见角色和时期后再发起对话。对话使用本地检索和规则模拟。
              </p>
              <small>2026.12.16　 ·　桌面预览</small>
              <h3>全身旋转展示与角色档案</h3>
              <p>
                <b>把片段写进角色经历</b>
                　双击画布添加便签，也可以拖入或粘贴图片。点击「融合至设定」查看预览，勾选要写入的内容。
              </p>
              <p>
                <b>从旋转台进入档案</b>
                　左右拖动底座，或点选右侧角度。点击人物进入档案，切换定格动作与静态原画，底栏可以换装。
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
                　底栏点击头像切换角色，再点一次进入档案。还没上传封面的角色，也有自己的星图。
              </p>
              <p>
                <b>看清每一套造型</b>
                　角色立绘独立于背景，换装时场景和色调一起切换。看完大图，回到之前的分类。
              </p>
              <p>
                <b>从灵感到故事</b>
                　预览并确认写入后可直达新段落。对话时能看见刚发的话和角色的回应状态。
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
                产品优化记录 <small>2.0 本地版</small>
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
                    ) {
                      set("");
                      choose(list[0], { enter: true });
                    }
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
                  <button
                    key={x.id}
                    onClick={() => {
                      set("");
                      choose(x, { enter: true });
                    }}
                  >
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
    </>
  );
}
export function Home() {
  const { c, all, look } = useApp();
  const i = all.indexOf(c),
    max = Math.max(0, all.length - 9);
  const [start, scroll] = useState(() => Math.min(max, Math.max(0, i - 4)));
  React.useLayoutEffect(() => {
    scroll((s) => (i < s ? i : i >= s + 9 ? i - 8 : s));
  }, [i]);
  return (
    <main className="showroom">
      <Scene kind="harbor" />
      <Moonlight />
      <TurnStage key={c.id + look.image?.slice(-32)} />
      <Navigation>
        {(show) => (
          <section className="collectionBar">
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
        )}
      </Navigation>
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
  const { c, d, era, look, open, choose, cycle, arg, entry, finishEntry } =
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

  const slots = wardrobe(c),
    active = slots.indexOf(era.look);
  const start = Math.max(0, Math.min(active - 1, slots.length - 3));
  const persona = d.personality.split(/[，。\n、,]/).filter(Boolean);
  const display =
    d.appearance === profileLuna
      ? skinFor(look)?.description || d.appearance
      : d.appearance;
  const edit = (k) => open("edit", k);
  return (
    <main className={entry ? "showroom revealing" : "showroom"} key={c.id}>
      <div className="detailContent" inert={!!entry}>
        <Scene kind="harbor" />
        <Moonlight />
        <Plinth />
        <Navigation />
        <div className="living">
          <PortraitStage entering={!!entry}>
            <Character />
          </PortraitStage>
        </div>
        <section className="profileSide" aria-label="角色档案">
          <div className="line">
            <button className="worldLink" onClick={() => open("world")}>
              <Folder size={18} />
              <span>{d.world || "未设置世界观"}</span>
            </button>
            <button className="eraPicker" onClick={() => open("eras")}>
              <img src={svg.active} alt="" />
              <span>{era.label}</span>
              <ChevronDown size={16} />
            </button>
          </div>
          <div className="profileName">
            <h1
              title={d.name}
              style={{
                fontSize: d.name.length > 9 ? 36 : d.name.length > 5 ? 50 : 86,
              }}
            >
              {d.name}
            </h1>
            {d.role && <span title={d.role}>✦ {d.role}</span>}
          </div>
          <div className="profileGlass">
            <h3>
              基础设定
              <i />
            </h3>
            <div className="vitals">
              <button onClick={() => edit("age")}>
                <small>年龄</small>
                <span>
                  <b style={{ fontSize: d.age.length > 3 ? 20 : 36 }}>
                    {d.age || "—"}
                  </b>{" "}
                  岁
                </span>
              </button>
              <button
                onClick={() =>
                  d.personality ? read("personality") : edit("personality")
                }
              >
                <small>性格</small>
                <span>
                  <b>{persona[0] || "待填写"}</b>
                  {persona.slice(1).join("，")}
                </span>
              </button>
            </div>
            <button
              className="profileField"
              onClick={() =>
                d.appearance ? read("appearance") : edit("appearance")
              }
            >
              <small>外貌</small>
              <span>{display || "待填写"}</span>
            </button>
            <button
              className="profileField biography"
              onClick={() => (d.story ? read("story") : edit("story"))}
            >
              <h3>角色经历</h3>
              <span>{d.story || "记录角色的第一段经历…"}</span>
            </button>
          </div>
        </section>
        <section className="resources" aria-label="角色素材与操作">
          <div className="materialGlass">
            <button className="line" onClick={() => open("gallery")}>
              <h3>
                图片素材 <small>{String(c.pics.length).padStart(2, "0")}</small>
              </h3>
              <span>
                查看全部 <ChevronRight size={16} />
              </span>
            </button>
            <div className="materialGrid">
              {c.pics.slice(0, 4).map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => open("view", String(i))}
                  title={p.title}
                >
                  <Art src={p.src} alt={p.tag} />
                  <span>
                    {{
                      立绘: "角色立绘",
                      服装: "服装细节",
                      表情: "神情特写",
                      侧颜: p.src === art.side ? "兜帽侧颜" : "侧颜",
                    }[p.tag] ||
                      p.tag ||
                      p.title}
                  </span>
                </button>
              ))}
              {c.pics.length < 4 && (
                <button
                  aria-label="添加图片素材"
                  onClick={() => open("gallery")}
                >
                  <ImagePlus /> 添加图片
                </button>
              )}
            </div>
          </div>
          <div className="powerButtons">
            <Magic />
            <Magic ideas />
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
        <section className="collectionBar looksBar" aria-label="皮肤切换">
          <button title="查看全部形象" onClick={() => pick(true)}>
            角色皮肤 <small>{String(slots.length).padStart(2, "0")}</small>
            <ChevronDown size={15} />
          </button>
          <div className="lookChoices">
            {slots.slice(start, start + 3).map((i) => {
              const l = stageLook(c.looks[i]);
              return (
                <button
                  key={i}
                  aria-pressed={i === era.look}
                  style={{ "--cloth": l.tone }}
                  onClick={() => choose(c, { outfit: i })}
                >
                  <Art
                    src={
                      l.image === art.hood
                        ? "/art/frames/luna/pose-1.webp"
                        : l.image
                    }
                    alt=""
                    className={l.fit === "full" ? "costumeThumb" : ""}
                  />
                  <span>{l.title}</span>
                </button>
              );
            })}
          </div>
          <div className="lookTools">
            <button
              onClick={() => setAdd(true)}
              title="添加立绘"
              aria-label="添加立绘"
            >
              <Plus size={16} />
            </button>
            {slots.length > 1 && (
              <>
                <button aria-label="上一套" onClick={() => cycle(-1)}>
                  <ArrowLeft size={18} />
                </button>
                <span>
                  {String(active + 1).padStart(2, "0")} /{" "}
                  {String(slots.length).padStart(2, "0")}
                </span>
                <button aria-label="下一套" onClick={() => cycle(1)}>
                  <ArrowRight size={18} />
                </button>
              </>
            )}
          </div>
        </section>
      </div>
      {entry && <Reveal entry={entry} finish={finishEntry} />}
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
            ) : field === "appearance" ? (
              display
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
  const { d, c, update, open, all, era } = useApp(),
    r = room(c),
    [panel, pick] = useState(""),
    [pending, pause] = useState(null),
    [suggestion, suggest] = useState(null),
    [selected, select] = useState(null),
    [failed, fail] = useState(false),
    [hidden, hide] = useState(false),
    [history, show] = useState(false),
    [closing, setClosing] = useState(false),
    [echo, setEcho] = useState(""),
    [text, set] = useState(r.draft),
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
  const excerpts = React.useMemo(() => sectionsFor(all, c), [all, c]);
  const allowed = React.useMemo(
    () =>
      new Set([
        ...excerpts.map((x) => x.id),
        ...r.memories
          .filter((m) => !m.off && (!m.world || m.world === d.world))
          .map((m) => m.id),
      ]),
    [all, c],
  );
  function display(m) {
    if (!m?.refs?.some((id) => !allowed.has(id))) return m;
    return { text: "这条回复的依据已失效，请重新提问。", expired: true };
  }
  const messages = r.messages,
    last = display(messages.at(-1)),
    end = useRef(null),
    button = useRef(null);
  const draft = useRef(text),
    current = useRef(c);
  current.current = c;
  draft.current = text;
  const active = useRef(true);
  useEffect(
    () => () => {
      active.current = false;
      let ch = current.current;
      if (room(ch).draft !== draft.current)
        update(setRoom(ch, { draft: draft.current }));
    },
    [],
  );
  useEffect(() => {
    const fn = () => {
      if (draft.current !== room(current.current).draft)
        update(setRoom(current.current, { draft: draft.current }));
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
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) {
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
    respond(c, content);
  }
  async function respond(source, content, override = "", target = c) {
    fail(false);
    wait(true);
    try {
      const latest = visibleCharacters(await read("characters"));
      if (!active.current) return;
      const result = override
        ? {
            text: override,
            sources: ["本轮指定记忆"],
            refs: [pending.memory.id],
            version: era.versions[0].id,
          }
        : answer(source, latest, content);
      if (result.conflict) {
        pause({ memory: result.conflict, content });
        wait(false);
        return;
      }
      pause(null);
      const question = {
        id: uid(),
        me: true,
        text: content,
        version: era.versions[0].id,
      };
      draft.current = "";
      set("");
      const ok = await update(
        setRoom(target, {
          draft: "",
          messages: [
            ...messages,
            question,
            { me: false, id: uid(), ...result },
          ],
        }),
      );
      if (!active.current) return;
      if (!ok) throw Error();
      suggest(question);
      clearTimeout(echoTimer.current);
      setEcho(content);
      replyTimer.current = setTimeout(() => wait(false), 500);
      echoTimer.current = setTimeout(() => setEcho(""), 4200);
    } catch {
      if (!active.current) return;
      set(content);
      draft.current = content;
      fail(true);
      wait(false);
    }
  }
  function switchEra(id) {
    if (busy || id === c.era) return;
    const next = setRoom(c, { draft: text });
    current.current = next;
    update({ ...next, era: id });
  }
  function chooseMessage(msg, kind = msg.me ? "memory" : "correct") {
    show(false);
    select(msg);
    pick(kind);
  }
  function messageActions(msg) {
    if (display(msg).expired) return null;
    return (
      <>
        <button
          className="logAction"
          onClick={() => chooseMessage(msg, "memory")}
        >
          提议记忆
        </button>
        {!msg.me && (
          <button className="logAction" onClick={() => chooseMessage(msg)}>
            纠正这句
          </button>
        )}
      </>
    );
  }
  const needed = missing(d);
  if (needed.length)
    return (
      <main className="chatView">
        <div className="backscene" />
        <Modal title="再补充一点人设" close={() => open("detail")}>
          <div className="loreStack">
            <p>开聊前请补充{needed.join("、")}。</p>
            {Object.keys(required)
              .filter((k) => !d[k]?.trim())
              .map((k) => (
                <button
                  key={k}
                  className="btn primary"
                  onClick={() => open("edit", "chat-" + k)}
                >
                  补填{required[k]} <ArrowRight size={16} />
                </button>
              ))}
          </div>
        </Modal>
      </main>
    );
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
            <button className="round" onClick={() => open("knowledge")}>
              设定资料库
            </button>
            <button
              className="round"
              disabled={busy}
              onClick={() => {
                select(null);
                pick("memory");
              }}
            >
              长期记忆
            </button>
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
            <div className="echo" key={"echo-" + messages.length} title={echo}>
              我　·　{echo}
            </div>
          )}
          <div className="chatIdentity">
            <h2>{d.name}</h2>
            <select
              aria-label="对话时期"
              disabled={busy}
              value={c.era}
              onChange={(e) => switchEra(e.target.value)}
            >
              {c.eras.map((er) => (
                <option value={er.id} key={er.id}>
                  {er.label}
                </option>
              ))}
            </select>
            <small>本地模拟 · 第 {era.versions.length} 版</small>
          </div>
          <p key={messages.length} aria-live="polite">
            {failed ? (
              <button role="alert" onClick={() => respond(c, text.trim())}>
                暂时无法回复，重试
              </button>
            ) : busy ? (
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
          <div className="chatExtras">
            {suggestion && (
              <button disabled={busy} onClick={() => chooseMessage(suggestion)}>
                提议记忆
              </button>
            )}
            <button
              disabled={
                busy || (!r.corrections.length && (!last || last.expired))
              }
              onClick={() => {
                select(null);
                pick("correct");
              }}
            >
              纠正回复
              {r.corrections.length
                ? " · " + r.corrections.length + " 份草稿"
                : ""}
            </button>
            {last?.sources?.length > 0 && (
              <button disabled={busy} onClick={() => pick("evidence")}>
                查看依据 <ChevronRight size={14} />
              </button>
            )}
            <button
              disabled={busy || !messages.length}
              onClick={() => {
                update(
                  setRoom(c, {
                    messages: [],
                    sessions: [messages, ...r.sessions],
                    draft: "",
                  }),
                );
                set("");
                draft.current = "";
                suggest(null);
                fail(false);
                setEcho("");
              }}
            >
              新会话
            </button>
          </div>
          <form onSubmit={send}>
            <input
              aria-label="回复"
              readOnly={busy}
              value={text}
              maxLength={1500}
              onChange={(e) => {
                set(e.target.value);
                fail(false);
              }}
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
      {(panel === "memory" || pending) && (
        <MemoryPanel
          source={selected}
          proposal={selected?.text.replace(
            /^(请)?(记住|记得|记一下)[，：: ]*/,
            "",
          )}
          conflict={pending?.memory}
          close={() => {
            pick("");
            pause(null);
            if (selected) suggest(null);
            select(null);
          }}
          resolve={(who, override, next) =>
            respond(who || c, pending.content, override, next)
          }
        />
      )}
      {panel === "evidence" && (
        <Modal title="本轮回复依据" close={() => pick("")}>
          <div className="loreStack">
            <small>
              {d.name} · {era.label} · {last.sources[0]}
            </small>
            <div className="loreSample">
              <p>{last.text}</p>
            </div>
            {excerpts
              .filter((x) => last.refs?.includes(x.id) && x.text !== last.text)
              .map((x) => (
                <details key={x.id}>
                  <summary>查看已授权原文</summary>
                  <p>{x.text}</p>
                </details>
              ))}
            <small>本地规则摘录 · 仅使用本期获准内容</small>
          </div>
        </Modal>
      )}
      {panel === "correct" && (
        <Correction
          last={selected || last}
          close={() => {
            pick("");
            select(null);
          }}
        />
      )}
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
              <h2>
                {d.name} · {era.label}
              </h2>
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
              {r.sessions.map((session, n) => (
                <details key={n}>
                  <summary>以往会话 · {session.length} 条</summary>
                  {session.map((m, i) => (
                    <p key={i}>
                      {m.me ? "我" : d.name}　{display(m).text}{" "}
                      {messageActions(m)}
                    </p>
                  ))}
                </details>
              ))}
              {messages.map((msg, i) => (
                <div key={i} className={msg.me ? "me" : ""}>
                  <small>{msg.me ? "我" : d.name}</small>
                  <p>{display(msg).text}</p>
                  {messageActions(msg)}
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
