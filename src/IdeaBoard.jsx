import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Plus,
  ImagePlus,
  StickyNote,
  Minus,
  Trash2,
  Sparkles,
  Palette,
  GripHorizontal,
  Expand,
  Library,
  PanelRight,
  LayoutGrid,
  ChevronRight,
  Check,
} from "lucide-react";
import { Avatar, Modal, useApp } from "./Common";
import { useDraft } from "./Drafts";
import { uid, archive } from "./model";
import { topics, colors, worldPoint, zoomAt, proposed } from "./boardModel";
import { FusionShow, FusionPreview } from "./Fusion";

function loadImage(file) {
  if (
    !/^image\/(jpeg|png|webp|avif)$/.test(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error("请选择 8 MB 以内的 PNG、JPEG、WebP 或 AVIF");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(Error("无法读取图片"));
    reader.onload = async () => {
      try {
        const image = new Image();
        image.src = String(reader.result);
        await image.decode();
        resolve(image.src);
      } catch {
        reject(Error("图片无法解码"));
      }
    };
    reader.readAsDataURL(file);
  });
}
function Note({ node, selected, select, patch, remove, start, preview }) {
  const [palette, expand] = useState(false);
  return (
    <article
      className={"thought" + (selected ? " picked" : "")}
      data-id={node.id}
      style={{ left: node.x, top: node.y, "--chip": node.color }}
      onPointerDown={(e) => {
        e.stopPropagation();
        select(node.id);
        if (
          e.target instanceof Element &&
          !e.target.closest("button,input,select,textarea")
        )
          start(e, node);
      }}
      onFocus={() => select(node.id)}
    >
      <div className="line noteBar">
        <select
          aria-label="灵感标签"
          value={node.tag}
          onChange={(e) => patch({ tag: e.target.value })}
        >
          {Object.keys(topics).map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <GripHorizontal size={16} />
        <button
          aria-label="颜色标记"
          title="颜色标记"
          onClick={() => expand(!palette)}
        >
          <Palette size={15} />
        </button>
        <button aria-label="删除节点" title="删除节点" onClick={remove}>
          <Trash2 size={15} />
        </button>
      </div>
      {palette && selected && (
        <div className="noteColors">
          {colors.map((color, i) => (
            <button
              key={color}
              aria-label={["紫色", "青色", "橙色", "粉色", "蓝色"][i]}
              style={{ background: color }}
              onClick={() => {
                patch({ color });
                expand(false);
              }}
            >
              {color === node.color && <Check size={13} />}
            </button>
          ))}
        </div>
      )}
      {node.title && <b>{node.title}</b>}
      {node.src && (
        <div className="noteImage">
          <img
            draggable={false}
            src={node.src}
            alt="图片灵感"
            onDoubleClick={preview}
          />
          <button title="预览图片" aria-label="预览图片" onClick={preview}>
            <Expand size={15} />
          </button>
        </div>
      )}
      <textarea
        aria-label={node.src ? "图片备注" : "灵感文字"}
        placeholder={node.src ? "添加图片备注…" : "写下你的灵感…"}
        rows={node.src ? 2 : 4}
        value={node.text}
        onChange={(e) => patch({ text: e.target.value })}
      />
    </article>
  );
}

const origin = { x: 0, y: 0, z: 1 };
export function IdeaBoard() {
  const { c, d, open, era, toast, update } = useApp();
  const draft = useDraft("board:" + c.id + ":" + c.era, {
    nodes: [],
    view: origin,
  });
  const { nodes, view } = draft.value;
  const area = useRef(null),
    file = useRef(null),
    drag = useRef(null),
    world = useRef(null),
    alive = useRef(true);
  const [selected, select] = useState(""),
    [preview, inspect] = useState(null),
    [stage, step] = useState("edit"),
    [queue, prepare] = useState([]),
    [tray, toggle] = useState(() => !matchMedia("(max-width: 760px)").matches),
    [loading, busy] = useState(false);
  const editing = stage === "edit",
    pending = c.ideas.filter((n) => !n.written);
  useEffect(() => {
    const compact = matchMedia("(max-width: 760px)");
    const adapt = () => toggle(!compact.matches);
    compact.addEventListener("change", adapt);
    return () => compact.removeEventListener("change", adapt);
  }, []);
  const showTray = tray && pending.length > 0;
  const locked = !editing || draft.loading || !!preview;
  function saveNodes(fn) {
    draft.patch((old) => ({ nodes: fn(old.nodes) }));
  }
  function patch(id, props) {
    saveNodes((rows) =>
      rows.map((n) => (n.id === id ? { ...n, ...props } : n)),
    );
  }
  function del(id) {
    saveNodes((rows) => rows.filter((n) => n.id !== id));
    select("");
  }
  function center() {
    const rect = area.current.getBoundingClientRect();
    return { x: rect.width / 2, y: rect.height / 2 };
  }
  function add(items, point = null) {
    if (locked) return;
    const middle = center(),
      p = point || worldPoint(view, middle.x, middle.y);
    const cols = Math.max(
      1,
      Math.min(3, Math.floor((middle.x * 2 - 40) / (264 * view.z))),
    );
    const fresh = items.map((data, i) => {
      const index = nodes.length + i,
        row = Math.floor(index / cols),
        col = index % cols;
      const x = p.x - 123 + (point ? i * 28 : (col - (cols - 1) / 2) * 268);
      const y =
        p.y -
        (point ? 85 : Math.min(166, middle.y / view.z - 32)) +
        (point ? i * 20 : Math.min(row, 4) * 36);
      return {
        id: uid(),
        text: "",
        tag: "背景",
        color: colors[(nodes.length + i) % colors.length],
        x,
        y,
        ...data,
      };
    });
    saveNodes((rows) => [...rows, ...fresh]);
    select(fresh.at(-1).id);
    if (!fresh[0].src)
      requestAnimationFrame(() =>
        area.current
          ?.querySelector('[data-id="' + fresh[0].id + '"] textarea')
          ?.focus({ preventScroll: true }),
      );
  }
  function point(e) {
    const r = area.current.getBoundingClientRect();
    return worldPoint(view, e.clientX - r.left, e.clientY - r.top);
  }
  async function upload(files, p = null) {
    if (locked || loading || !files.length) return;
    busy(true);
    const items = [];
    try {
      for (const f of files) {
        try {
          items.push({ src: await loadImage(f), tag: "外貌" });
        } catch (err) {
          toast(err.message);
        }
      }
      if (alive.current && items.length) add(items, p);
    } finally {
      if (alive.current) busy(false);
    }
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    function paste(e) {
      if (locked || document.querySelector("dialog[open]")) return;
      const files = [...e.clipboardData.files].filter((f) =>
        f.type.startsWith("image/"),
      );
      if (files.length) {
        e.preventDefault();
        upload(files);
      }
    }
    function keys(e) {
      if (
        locked ||
        !selected ||
        e.defaultPrevented ||
        e.target.closest("textarea,input,select,dialog")
      )
        return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        del(selected);
      }
    }
    window.addEventListener("paste", paste);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("paste", paste);
      window.removeEventListener("keydown", keys);
    };
  });
  function zoom(factor, p = center()) {
    draft.patch({ view: zoomAt(view, p.x, p.y, factor) });
  }
  useEffect(() => {
    const el = area.current;
    if (!el || locked) return;
    const wheel = (e) => {
      if (
        e.target.closest("textarea") &&
        e.target.scrollHeight > e.target.clientHeight &&
        !e.ctrlKey
      )
        return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoom(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.002), {
        x: e.clientX - r.left,
        y: e.clientY - r.top,
      });
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  });
  function start(e, node = null) {
    if (e.button || locked) return;
    if (!node) {
      select("");
      document.activeElement instanceof HTMLElement &&
        document.activeElement.blur();
    }
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    drag.current = {
      node,
      el,
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      dx: 0,
      dy: 0,
    };
  }
  function move(e) {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    const scale = g.node ? view.z : 1;
    g.dx = (e.clientX - g.x) / scale;
    g.dy = (e.clientY - g.y) / scale;
    const shift = "translate3d(" + g.dx + "px," + g.dy + "px,0)";
    if (g.node) g.el.style.transform = shift;
    else world.current.style.translate = g.dx + "px " + g.dy + "px";
  }
  function drop() {
    const g = drag.current;
    if (!g) return;
    drag.current = null;
    if (!g.dx && !g.dy) return;
    if (g.node) {
      g.el.style.transform = "";
      patch(g.node.id, { x: g.node.x + g.dx, y: g.node.y + g.dy });
    } else {
      world.current.style.translate = "";
      draft.patch({ view: { ...view, x: view.x + g.dx, y: view.y + g.dy } });
    }
  }
  function arrange() {
    const { x, y } = center(),
      cols = Math.min(nodes.length, Math.max(1, Math.floor((x * 2) / 270))),
      rows = Math.ceil(nodes.length / cols);
    const h = nodes.some((n) => n.src) ? 322 : 218,
      z = Math.max(
        0.32,
        Math.min(1, (y * 2 - 100) / (rows * h), (x * 2 - 50) / (cols * 270)),
      );
    draft.patch({
      view: {
        x: x - cols * 135 * z,
        y: Math.max(28, y - (rows * h * z) / 2 - 15),
        z,
      },
      nodes: nodes.map((n, i) => ({
        ...n,
        x: (i % cols) * 270 + 12,
        y: Math.floor(i / cols) * h,
      })),
    });
  }
  async function fuse() {
    const list = proposed(nodes);
    if (!list.length) return toast("先在便签写下内容，或添加一张图片");
    // Even a cancelled preview leaves a recoverable source in the library.
    let next = c;
    for (const item of list) {
      const original = c.ideas.find((i) => i.id === item.source);
      if (original?.written) return toast("部分素材已写入，请移除对应便签");
      item.source = original?.id || item.id;
      if (!original?.archived)
        next = archive(
          next,
          original || {
            id: item.source,
            cat:
              item.tag === "外貌" || item.tag === "性格" ? item.tag : "故事线",
            title: item.title || item.text.slice(0, 24) || "图片素材",
            content: item.text,
            src: item.src,
          },
        );
    }
    if (next !== c) {
      const updated = nodes.map((n) => {
        const r = list.find((a) => a.id === n.id);
        return r ? { ...n, source: r.source } : n;
      });
      const receipt = draft.stage({ nodes: updated });
      if (!(await update(next, receipt))) return;
      receipt.accept();
    }
    prepare(list);
    step("show");
  }
  async function complete(person, chosen) {
    const ids = new Set(chosen.map((n) => n.id));
    const remaining = nodes.filter((n) => !ids.has(n.id));
    const receipt = draft.stage({ nodes: remaining });
    if (!(await update(person, receipt))) return false;
    receipt.accept();
    select("");
    step("edit");
    prepare([]);
    return true;
  }
  const cancel = () => {
    step("edit");
    prepare([]);
  };
  return (
    <main className="workshop">
      <header className="line" inert={!editing}>
        <button className="round" aria-label="返回档案" onClick={() => open()}>
          <ArrowLeft size={18} />
        </button>
        <Avatar who={c} />
        <div className="workspaceName">
          <h2>灵感画布</h2>
          <small>
            {d.name} · {era.label}
          </small>
        </div>
        <div className="boardState">{draft.notice}</div>
        <button className="btn" onClick={() => open("knowledge")}>
          导入资料
        </button>
        <button className="btn" onClick={() => open("library")}>
          <Library size={17} />
          灵感列表
        </button>
        <button
          className="btn primary fuse"
          disabled={draft.loading || loading || !nodes.length}
          onClick={fuse}
        >
          <Sparkles size={17} />
          预览设定改动 {nodes.length > 0 && <span>{nodes.length}</span>}
        </button>
      </header>
      <div className="desk">
        <section
          className="workarea"
          ref={area}
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            upload([...e.dataTransfer.files], point(e));
          }}
        >
          <div
            className="infinite"
            inert={!editing || draft.loading}
            onPointerDown={(e) => start(e)}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={drop}
            onLostPointerCapture={drop}
            onDoubleClick={(e) => {
              if (e.target instanceof Element && !e.target.closest(".thought"))
                add([{}], point(e));
            }}
          >
            <div
              className="boardWorld"
              ref={world}
              style={{
                transform:
                  "translate3d(" +
                  view.x +
                  "px," +
                  view.y +
                  "px,0) scale(" +
                  view.z +
                  ")",
              }}
            >
              {nodes.map((n) => (
                <Note
                  key={n.id}
                  node={n}
                  selected={selected === n.id}
                  select={select}
                  patch={(props) => patch(n.id, props)}
                  remove={() => del(n.id)}
                  start={start}
                  preview={() => inspect(n)}
                />
              ))}
            </div>
          </div>
          {!nodes.length && !draft.loading && (
            <div className="blankDesk">
              <div className="starMark">
                <Sparkles size={33} />
              </div>
              <h2>从一个念头开始</h2>
              <p>双击任意位置写下灵感，也可以拖入或粘贴图片</p>
              <div>
                <button className="btn" onClick={() => add([{}])}>
                  <StickyNote size={16} />
                  新建便签
                </button>
                <button className="btn" onClick={() => file.current.click()}>
                  <ImagePlus size={16} />
                  添加图片
                </button>
              </div>
            </div>
          )}
          <div
            className="boardTools"
            inert={!editing || draft.loading}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <button
              title="添加文字便签"
              aria-label="添加文字便签"
              onClick={() => add([{}])}
            >
              <StickyNote size={19} />
            </button>
            <button
              title="上传图片"
              aria-label="上传图片"
              disabled={loading}
              onClick={() => file.current.click()}
            >
              <ImagePlus size={20} />
            </button>
            <input
              type="file"
              ref={file}
              accept="image/png,image/jpeg,image/webp,image/avif"
              hidden
              multiple
              onChange={(e) => {
                upload([...e.target.files]);
                e.target.value = "";
              }}
            />
            <button
              title="自动排版"
              aria-label="自动排版"
              onClick={arrange}
              disabled={!nodes.length}
            >
              <LayoutGrid size={18} />
            </button>
          </div>
          <div className="boardScale" inert={!editing}>
            <button aria-label="缩小" onClick={() => zoom(0.85)}>
              <Minus size={16} />
            </button>
            <button
              title="重置视图"
              onClick={() => draft.patch({ view: origin })}
            >
              {Math.round(view.z * 100)}%
            </button>
            <button aria-label="放大" onClick={() => zoom(1.18)}>
              <Plus size={16} />
            </button>
          </div>
          {pending.length > 0 && !showTray && (
            <button
              className="trayOpen btn"
              inert={!editing}
              onClick={() => toggle(true)}
            >
              <PanelRight size={15} />
              可用素材 · {pending.length}
            </button>
          )}
          {stage === "show" && (
            <FusionShow
              area={area}
              items={queue}
              scale={view.z}
              done={() => step("preview")}
              cancel={cancel}
            />
          )}
        </section>
        {showTray && (
          <aside inert={!editing} className="inbox">
            <h3 className="line">
              可用素材 · {pending.length}
              <button aria-label="折叠待归档" onClick={() => toggle(false)}>
                <PanelRight size={17} />
              </button>
            </h3>
            <small>点击灵感放入画布</small>
            {pending.map((n) => (
              <button
                className="sourceIdea"
                key={n.id}
                disabled={draft.loading || nodes.some((a) => a.source === n.id)}
                onClick={() => {
                  if (matchMedia("(max-width: 760px)").matches) toggle(false);
                  add([
                    {
                      source: n.id,
                      tag: n.cat === "故事线" ? "背景" : n.cat,
                      text: n.content,
                      title: n.title,
                      src: n.src,
                    },
                  ]);
                }}
              >
                {n.src && <img src={n.src} alt="" />}
                <span>
                  {n.archived ? "" : "待归档 · "}
                  {n.title}
                </span>
                <Plus size={16} />
              </button>
            ))}
            <button className="moreIdeas" onClick={() => open("library")}>
              查看全部灵感 <ChevronRight size={14} />
            </button>
          </aside>
        )}
      </div>
      {preview && (
        <Modal title="图片灵感" wide close={() => inspect(null)}>
          <img className="ideaZoom" src={preview.src} alt="图片预览" />
          <p>{preview.text}</p>
        </Modal>
      )}
      {stage === "preview" && (
        <FusionPreview items={queue} cancel={cancel} complete={complete} />
      )}
    </main>
  );
}
