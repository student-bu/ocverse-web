import { hasTransparentBackground } from "./transparent";
import { useDraft } from "./Drafts";
import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Plus,
  Check,
  Upload as UploadIcon,
  Link2,
  ImagePlus,
  ChevronDown,
  ArrowUpRight,
  Sparkles,
  Download,
} from "lucide-react";
import {
  Art,
  Avatar,
  Arrows,
  Modal,
  Page,
  Toggle,
  Upload,
  useApp,
  go,
} from "./Common";
import {
  art,
  uid,
  profile,
  fields,
  createCharacter,
  createEra,
  period,
  revision,
  archive,
  categories,
} from "./model";
export function Editor() {
  const { page, all, arg, c, d, look, update, open, toast } = useApp(),
    fresh = page === "create";
  const draft = useDraft(fresh ? "create" : "profile:" + c.id + ":" + c.era, {
    form: fresh
      ? {
          name: "",
          world: "月港纪事",
          role: "",
          age: "",
          appearance: "",
          personality: "",
          story: "",
        }
      : d,
    cover: fresh ? null : c.cover,
    check: true,
  });
  if (draft.loading) return null;
  const { form, cover, check } = draft.value,
    set = (form) => draft.patch({ form }),
    pick = (cover) => draft.patch({ cover }),
    toggle = (check) => draft.patch({ check });
  const tile = !fresh && cover === c.cover ? c.tile : null;
  async function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim()]),
    );
    if (!data.name || !data.world) return toast("请填写角色名和所属世界观");
    if (
      check &&
      all.some(
        (x) =>
          (fresh || c.id !== x.id) &&
          profile(x).name === data.name &&
          profile(x).world === data.world,
      )
    )
      return toast("同一世界观已有这个名字，请修改或关闭冲突检查");
    if (check && data.age && !/^\d+$/.test(data.age))
      return toast("年龄请填写数字，特殊设定可关闭冲突检查");
    const changed = Object.keys(fields)
      .filter((k) => d[k] !== data[k])
      .map((k) => fields[k]);
    const useCover =
      cover &&
      (fresh || !look.image) &&
      (await hasTransparentBackground(cover));
    let next;
    if (fresh) {
      next = createCharacter(data, cover, [
        {
          title: "默认形象",
          tone: "#c1adff",
          hue: 0,
          scene: art.port,
          image: useCover ? cover : null,
          fit: "full",
        },
      ]);
    } else {
      next = { ...c, cover, tile };
      if (useCover)
        next.looks = c.looks.map((l) =>
          l === look ? { ...l, image: cover, fit: "full", tile: null } : l,
        );
      if (changed.length)
        next = revision(next, data, "更新" + changed.join("、"));
    }
    if (!(await update(next))) return;
    draft.clear();
    go("detail", next.id);
    toast(fresh ? "角色已创建" : "设定已保存");
  }
  return (
    <Page
      title={fresh ? "新建角色" : "编辑设定"}
      hide={fresh}
      action={draft.notice}
      back={fresh ? "home" : "detail"}
    >
      <form onSubmit={submit} className="split editor">
        <div className="coverPanel panel">
          <Art src={cover} tile={tile} alt={form.name} />
          <section>
            <h2>{form.name || "新角色"}</h2>
            <Upload onChange={pick}>
              <ImagePlus size={17} />
              {cover ? "更换封面" : "上传封面"}
            </Upload>
          </section>
        </div>
        <section className="panel padded formFields">
          <div className="fieldGrid">
            {Object.entries(fields).map(([k, label]) => {
              let attrs = {
                value: form[k],
                required: k === "name" || k === "world",
                autoFocus: k === (arg || "name"),
                onChange: (e) => set({ ...form, [k]: e.target.value }),
                placeholder: "填写" + label,
                maxLength: {
                  age: 5,
                  name: 24,
                  role: 48,
                  world: 25,
                  story: 6000,
                  personality: 1500,
                  appearance: 2500,
                }[k],
              };
              return (
                <label className={k} key={k}>
                  {label}
                  {k === "story" ? (
                    <textarea {...attrs} />
                  ) : (
                    <input
                      {...attrs}
                      list={k === "world" ? "worlds" : undefined}
                    />
                  )}
                </label>
              );
            })}
          </div>
          <datalist id="worlds">
            {[...new Set(all.map((x) => profile(x).world))].map((x) => (
              <option value={x} key={x} />
            ))}
          </datalist>
          <footer>
            <label className="check">
              <input
                type="checkbox"
                checked={check}
                onChange={() => toggle(!check)}
              />
              保存时检查设定冲突
            </label>
            <button
              type="button"
              className="btn"
              onClick={() => open(fresh ? "home" : "detail")}
            >
              取消
            </button>
            <button className="btn primary">
              <Check size={16} />
              {fresh ? "创建角色" : "保存设定"}
            </button>
          </footer>
        </section>
      </form>
    </Page>
  );
}
const cats = Object.keys(categories);
function Category({ value, onChange }) {
  return (
    <select
      aria-label="灵感分类"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {cats.map((k) => (
        <option key={k}>{k}</option>
      ))}
    </select>
  );
}
function archiveNotice(toast, c, idea) {
  const field = categories[idea.cat];
  toast("已写入" + period(c).label + " · " + fields[field], () =>
    go("detail", c.id, "read-" + field),
  );
}
export function Ideas() {
  const { c, d, open, update, toast, era } = useApp();
  const [tab, set] = useState("待归档"),
    [recent, sort] = useState(true);
  const filtered = (t) =>
    c.ideas.filter(
      (i) =>
        t === "全部灵感" ||
        (t === "待归档" ? !i.archived : t === i.cat && i.archived),
    );
  const items = filtered(tab);
  if (!recent) items.reverse();
  async function save(i) {
    if (await update(archive(c, i))) archiveNotice(toast, c, i);
  }
  return (
    <Page
      title="灵感列表"
      back="ideas"
      action={
        <button className="btn primary" onClick={() => open("idea")}>
          <Plus size={18} />
          新建灵感
        </button>
      }
    >
      <div className="split ideasGrid">
        <aside className="panel ideaTabs">
          <div className="owner">
            <Avatar who={c} />
            <div>
              <h3>{d.name}</h3>
              <small>{d.role}</small>
            </div>
          </div>
          {["待归档", "全部灵感", ...cats].map((t) => (
            <button
              className={t === tab ? "chosen" : ""}
              key={t}
              onClick={() => set(t)}
            >
              {t}
              <span>{filtered(t).length}</span>
            </button>
          ))}
          <div className="hint">
            <Sparkles size={20} />
            <p>确认后才会写入 {d.name} 的档案。你也可以更改分类。</p>
          </div>
        </aside>
        <div className="ideas">
          <div className="line">
            <h2>{tab}</h2>
            <button onClick={() => sort(!recent)}>
              {recent ? "最近添加" : "最早添加"} <ChevronDown size={15} />
            </button>
          </div>
          {!items.length && (
            <div className="panel empty">
              这里还没有灵感
              <button className="btn" onClick={() => open("idea")}>
                记录一条灵感
              </button>
            </div>
          )}
          {items.map((i) => (
            <article className="panel idea" key={i.id}>
              <Art src={i.src || lookOf(c).scene} alt={i.title} />
              <div>
                <h3>{i.title}</h3>
                <p>{i.content}</p>
                <div className="line">
                  {i.archived ? (
                    <small>
                      已归入{i.archived} · {i.topic || i.cat}
                    </small>
                  ) : (
                    <>
                      <Category
                        value={i.cat}
                        onChange={(cat) =>
                          update({
                            ...c,
                            ideas: c.ideas.map((a) =>
                              i === a ? { ...a, cat } : a,
                            ),
                          })
                        }
                      />
                      <button
                        className="btn"
                        onClick={() => open("idea", i.id)}
                      >
                        编辑
                      </button>
                    </>
                  )}
                  {i.link && (
                    <a href={i.link} target="_blank" rel="noreferrer">
                      素材链接 ↗
                    </a>
                  )}
                  {!i.archived && (
                    <button className="btn primary" onClick={() => save(i)}>
                      确认归档
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </Page>
  );
}
function lookOf(c) {
  return c.looks[period(c).look];
}
export function IdeaForm() {
  const { open, c, arg, look, update, toast } = useApp(),
    old = c.ideas.find((i) => i.id === arg && !i.archived);
  const draft = useDraft("idea:" + c.id + ":" + c.era + ":" + (arg || "new"), {
    title: old?.title || "",
    content: old?.content || "",
    src: old?.src || look.scene,
    link: old?.link || "",
    add: !!old?.link,
    cat: old?.cat || "",
  });
  if (draft.loading) return null;
  const { title, content, src, link, add, cat } = draft.value,
    setTitle = (title) => draft.patch({ title }),
    setText = (content) => draft.patch({ content }),
    setSrc = (src) => draft.patch({ src }),
    setLink = (link) => draft.patch({ link }),
    toggle = (add) => draft.patch({ add }),
    setCat = (cat) => draft.patch({ cat });
  let suggestion = /衣|发|眼|耳坠|服|外貌|配色/.test(title + content)
    ? "外貌"
    : /性格|害怕|喜欢|讨厌|脾气/.test(title + content)
      ? "性格"
      : "故事线";
  async function submit(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return toast("请填写灵感标题和内容");
    if (add && link && !/^https?:\/\//i.test(link.trim()))
      return toast("仅支持 http 或 https 链接");
    const idea = {
      title: title.trim(),
      content: content.trim(),
      src,
      cat: cat || suggestion,
      id: old?.id || uid(),
      link: add ? link.trim() : "",
    };
    const arch = e.nativeEvent.submitter?.value === "yes";
    if (
      !(await update(
        arch
          ? archive(c, idea)
          : { ...c, ideas: [idea, ...c.ideas.filter((i) => i.id !== idea.id)] },
      ))
    )
      return;
    draft.clear();
    open("library");
    if (arch) archiveNotice(toast, c, idea);
    else toast("已存入待归档");
  }
  return (
    <Page
      title={old ? "编辑灵感" : "新建灵感"}
      back="library"
      action={draft.notice}
    >
      <form onSubmit={submit} className="split newIdea">
        <section className="panel padded">
          <Art src={src} className="ideaCover" alt="素材预览" />
          <div className="line">
            <Upload onChange={setSrc}>
              <ImagePlus size={18} />
              更换图片
            </Upload>
            <button className="btn" type="button" onClick={() => toggle(!add)}>
              <Link2 size={18} />
              {add ? "移除链接" : "添加链接"}
            </button>
          </div>
          {add && (
            <input
              aria-label="素材链接"
              type="url"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://…"
            />
          )}
        </section>
        <section className="panel padded formFields">
          <label>
            标题
            <input
              required
              value={title}
              maxLength={64}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="为灵感起个名字"
            />
          </label>
          <label>
            内容
            <textarea
              required
              value={content}
              maxLength={1200}
              onChange={(e) => setText(e.target.value)}
              placeholder="记下刚才闪过的想法…"
            />
          </label>
          <div className="hint line">
            <div>
              <h3>建议分类 · {suggestion}</h3>
              <small>
                归档后会补充到当前时期的{fields[categories[cat || suggestion]]}
                。
              </small>
            </div>
            <Category value={cat || suggestion} onChange={setCat} />
          </div>
          <footer>
            <button
              className="btn"
              type="button"
              onClick={() => open("library")}
            >
              取消
            </button>
            <button className="btn" value="no">
              暂存到待归档
            </button>
            <button className="btn primary" value="yes">
              确认归档
            </button>
          </footer>
        </section>
      </form>
    </Page>
  );
}
const galleryTags = ["全部", "立绘", "表情", "服装", "侧颜", "其他"];
export function Gallery() {
  const { c, open, update, toast } = useApp(),
    [tag, set] = useState(() => galleryTags[history.state?.filter] || "全部"),
    [pic, edit] = useState(null);
  const tags = galleryTags.slice(1);
  React.useLayoutEffect(() => {
    if (history.state?.top) window.scrollTo(0, history.state.top);
  }, []);

  function showPicture(index) {
    const filter = galleryTags.indexOf(tag);
    history.replaceState({ filter, top: window.scrollY }, "");
    open("view", index + "-g" + filter);
  }
  return (
    <Page
      title="角色设定图"
      action={
        <Upload
          className="btn primary"
          onChange={(src) =>
            edit({ src, title: "", tag: tag === "全部" ? "立绘" : tag })
          }
        >
          <UploadIcon size={18} />
          上传设定图
        </Upload>
      }
    >
      <div className="filters">
        {["全部", ...tags].map((v) => (
          <button
            key={v}
            onClick={() => set(v)}
            className={v === tag ? "chosen" : ""}
          >
            {v}
          </button>
        ))}
      </div>
      <div className="galleryGrid">
        {c.pics.map(
          (p, i) =>
            (tag === "全部" || tag === p.tag) && (
              <button
                className="panel"
                key={p.id}
                onClick={() => showPicture(i)}
              >
                <Art src={p.src} alt={p.tag} />
                <div>
                  <h3>{p.title}</h3>
                  <small>{p.tag}</small>
                </div>
              </button>
            ),
        )}
      </div>
      {!c.pics.some((p) => tag === "全部" || tag === p.tag) && (
        <div className="panel empty">
          还没有{tag === "全部" ? "设定" : tag}图，点击右上角添加。
        </div>
      )}
      {pic && (
        <Modal title="上传设定图" close={() => edit(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!pic.title.trim()) return toast("请填写名称");
              update({ ...c, pics: [...c.pics, { ...pic, id: uid() }] });
              set("全部");
              edit(null);
              toast("已加入图集");
            }}
          >
            <Art src={pic.src} className="previewUpload" />
            <label>
              图片名称
              <input
                autoFocus
                required
                maxLength={40}
                value={pic.title}
                onChange={(e) => edit({ ...pic, title: e.target.value })}
              />
            </label>
            <label>
              类型
              <select
                value={pic.tag}
                onChange={(e) => edit({ ...pic, tag: e.target.value })}
              >
                {tags.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <button className="btn primary">保存到图集</button>
          </form>
        </Modal>
      )}
    </Page>
  );
}
export function Viewer() {
  const { c, arg = "" } = useApp();
  const [raw, filter] = arg.split("-g");
  const tag = galleryTags[filter];
  const pics = c.pics.filter((p) => !tag || tag === "全部" || p.tag === tag);
  const index = Math.max(0, pics.indexOf(c.pics[Number(raw)])),
    p = pics[index];
  function close() {
    if (history.state?.fromApp) history.back();
    else location.replace(tag ? "#gallery/" + c.id : "#detail/" + c.id);
  }
  function move(n) {
    if (pics.length <= 1) return;
    const next = c.pics.indexOf(pics[(n + pics.length) % pics.length]);
    const state = history.state;
    location.replace("#view/" + c.id + "/" + next + (tag ? "-g" + filter : ""));
    history.replaceState(state, "");
  }
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") move(index - 1);
      if (e.key === "ArrowRight") move(index + 1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  if (!p) return <Gallery />;
  return (
    <main className="viewer">
      <header className="line">
        <button className="btn" onClick={close}>
          <ArrowLeft size={18} />
          {tag ? "返回图集" : "返回档案"}
        </button>
        <span>
          {p.tag}　{index + 1} / {pics.length}
        </span>
        <a className="btn" href={p.src} download={p.title}>
          <Download size={18} />
          下载
        </a>
      </header>
      <div className="lightbox">
        <img key={index} src={p.src} alt={p.title} />
        {pics.length > 1 && <Arrows onMove={(n) => move(index + n)} />}
      </div>
      <div className="filmstrip">
        {pics.map((a, i) => (
          <button
            key={a.id}
            className={i === index ? "selected" : ""}
            onClick={() => move(i)}
          >
            <Art src={a.src} alt={a.title} />
          </button>
        ))}
      </div>
    </main>
  );
}
export function Eras() {
  const { c, era, choose, open } = useApp();
  return (
    <Page
      title="时期与形态"
      action={
        <button className="btn primary" onClick={() => open("newEra")}>
          <Plus size={17} />
          新增时期
        </button>
      }
    >
      <div className="eraGrid">
        {c.eras.map((e) => {
          const l = c.looks[e.look],
            active = era === e;
          return (
            <section
              className={"panel era " + (active ? "current" : "")}
              key={e.id}
            >
              <Art
                src={
                  c.id === "luna" && e.label === "少年期" ? art.wear : l.image
                }
                tile={l.tile}
                alt={e.label}
              />
              <div>
                <small>{active ? "● 当前生效" : "已保留"}</small>
                <h2>{e.label}</h2>
                <p>{e.desc || e.versions[0].data.story || "暂无时期说明"}</p>
                <button
                  className={"btn " + (!active ? "primary" : "")}
                  onClick={() =>
                    active
                      ? open("detail")
                      : choose(c, { activate: e.id, enter: true })
                  }
                >
                  {active ? "查看当前档案" : "设为生效时期"}
                </button>
              </div>
            </section>
          );
        })}
      </div>
      <div className="panel note">
        切换时期后，档案、导出和 AI
        对话会共同使用选中的设定。其他时期的资料会保留。
      </div>
    </Page>
  );
}
export function NewEra() {
  const { c, d, era, open, update, toast } = useApp(),
    [base, set] = useState(era.id),
    [label, name] = useState(""),
    [age, setAge] = useState(""),
    [desc, setDesc] = useState("");
  const src = c.eras.find((x) => x.id === base);
  function submit(e) {
    e.preventDefault();
    if (!label.trim() || c.eras.some((x) => x.label === label.trim()))
      return toast("时期名称不能为空或重复");
    let item = createEra(
      label.trim(),
      { ...src.versions[0].data, age: age.trim() || src.versions[0].data.age },
      src.look,
      desc.trim(),
    );
    update({ ...c, eras: [...c.eras, item] });
    open("eras");
    toast("新时期已创建，可随时设为生效时期");
  }
  return (
    <Page title="新增时期" back="eras">
      <form className="split editor" onSubmit={submit}>
        <div className="coverPanel panel">
          <Art src={c.cover} tile={c.tile} alt={d.name} />
          <section>
            <h2>{d.name}</h2>
          </section>
        </div>
        <section className="panel padded formFields">
          <label>
            时期名称
            <input
              required
              maxLength={10}
              placeholder="例如 远航期"
              value={label}
              onChange={(e) => name(e.target.value)}
            />
          </label>
          <div className="line">
            <label>
              起始年龄
              <input
                maxLength={5}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder={src.versions[0].data.age}
              />
            </label>
            <label>
              从哪个时期复制设定
              <select value={base} onChange={(e) => set(e.target.value)}>
                {c.eras.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            时期说明
            <textarea
              value={desc}
              placeholder="在这个时期发生了什么？"
              maxLength={500}
              onChange={(e) => setDesc(e.target.value)}
            />
          </label>
          <p className="sub">
            保留{src.label}的全部设定和历史，新时期单独记录修改。
          </p>
          <footer>
            <button className="btn" type="button" onClick={() => open("eras")}>
              取消
            </button>
            <button className="btn primary">创建时期</button>
          </footer>
        </section>
      </form>
    </Page>
  );
}
export function World() {
  const { d, friends, choose } = useApp();
  return (
    <Page title={d.world} hide>
      <p className="intro">
        {d.world === "月港纪事"
          ? "每到满月，潮水都会带回一封没有寄出的信。"
          : "在这里查看同一世界中的角色。"}
      </p>
      <h2>
        这个世界的角色　<small>{friends.length}</small>
      </h2>
      <div className="worldGrid">
        {friends.map((x) => (
          <button
            className="panel"
            key={x.id}
            onClick={() => choose(x, { enter: true })}
          >
            <Art src={x.cover} tile={x.tile} alt={profile(x).name} />
            <span>
              <b>{profile(x).name}</b>
              {profile(x).role}
            </span>
            <ArrowUpRight />
          </button>
        ))}
      </div>
    </Page>
  );
}
