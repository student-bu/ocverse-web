import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Clipboard,
  FileUp,
  Link2,
  LockKeyhole,
  BookOpen,
  X,
} from "lucide-react";
import { useApp } from "./Common";
import { splitText } from "./lore";
import { uid } from "./model";

const demo = `# 月港纪事

潮汐塔的钟声每晚响三次。第三声响起时，最后一班渡船将离开月港。

Luna 在成年期发现，信使把星图藏在北岸灯塔的铜匣里。

Kai 在旧船坞修好了机械鲸，却没有向任何人透露启动口令。`;
const formats = { paste: "粘贴文本", file: "导入文件", link: "网页链接" };
const pageOf = (text = "") => ({ text, kind: "text", original: text });
const blank = () => ({
  title: "",
  url: "",
  pages: [pageOf()],
  index: 0,
  file: null,
  error: "",
});
const message = "未识别到正文，请换文件或粘贴文字";
async function extract(ext, body, signal, page = 0) {
  const r = await fetch("/__oc/read", {
    method: "POST",
    headers: {
      "X-OC-Import": "manual",
      "X-OC-Type": ext,
      "X-OC-Page": String(page),
    },
    body,
    signal,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.pages)
    throw Error(data.error || "无法提取，请用本地启动器打开");
  return data.pages.map((p) => ({ ...p, original: p.text }));
}
function useReader() {
  const ref = useRef(null);
  const [busy, set] = useState("");
  function cancel() {
    ref.current?.abort();
    ref.current = null;
    set("");
  }
  useEffect(() => () => ref.current?.abort(), []);
  async function read(label, action, onError) {
    cancel();
    const controller = new AbortController();
    ref.current = controller;
    set(label);
    try {
      await action(controller.signal);
    } catch (e) {
      if (!controller.signal.aborted) onError(e.message || message);
    } finally {
      if (ref.current === controller) cancel();
    }
  }
  return { busy, read, cancel };
}
function Progress({ busy, cancel }) {
  return (
    <div className="readProgress" role="status">
      <progress aria-label={busy} />
      {busy}
      <button type="button" onClick={cancel}>
        <X size={15} />
        取消读取
      </button>
    </div>
  );
}
export function LinkReader({ url, onRead }) {
  const { busy, read, cancel } = useReader();
  const [error, warn] = useState("");
  if (busy) return <Progress busy={busy} cancel={cancel} />;
  return (
    <>
      <button
        type="button"
        className="btn"
        disabled={!url}
        onClick={() =>
          read(
            "正在读取网页",
            async (signal) => {
              warn("");
              const pages = await extract("url", url, signal);
              if (!pages.some((p) => p.text)) throw Error(message);
              if (!signal.aborted)
                await onRead(pages.map((p) => p.text).join("\f"), pages);
            },
            warn,
          )
        }
      >
        读取正文
      </button>
      {error && <small role="alert">{error}，地址已保留。</small>}
    </>
  );
}
export function sourceParts(pages) {
  return pages.flatMap((p, index) =>
    splitText(p.text).map((part) => ({
      ...part,
      page: index + 1,
      id: uid(),
      approved: false,
      public: false,
      grants: {},
    })),
  );
}
export function ImportSource({ save }) {
  const { d } = useApp();
  const [mode, tab] = useState("paste"),
    [scope, setScope] = useState("world");
  const [drafts, set] = useState(() => ({
    paste: blank(),
    file: blank(),
    link: blank(),
  }));
  const { title, url, pages, index, file, error } = drafts[mode],
    page = pages[index];
  const patch = (changes) =>
    set((old) => ({ ...old, [mode]: { ...old[mode], ...changes } }));
  const change = (changes) =>
    patch({
      pages: pages.map((p, i) => (i === index ? { ...p, ...changes } : p)),
      error: "",
    });
  const { busy, read, cancel } = useReader(),
    input = useRef(null);
  const [saving, lock] = useState(false);
  const failed = pages.flatMap((p, i) =>
    !p.text.trim() && p.kind === "failed" ? [i] : [],
  );
  const pending = pages.flatMap((p, i) =>
    p.kind === "ocr" && !p.checked && p.text.trim() ? [i] : [],
  );
  const count = pages.reduce((n, p) => n + p.text.length, 0);
  const hasText = pages.some((p) => p.text.trim());
  const name = formats[mode];
  function sample(t, v) {
    if (
      drafts.paste.pages[0].text.trim() &&
      !window.confirm("替换当前粘贴区的文字为示例？")
    )
      return;
    tab("paste");
    set((old) => ({
      ...old,
      paste: { ...blank(), title: t, pages: [pageOf(v)] },
    }));
  }
  function load(f, retry = false) {
    if (!f) return;
    patch({ error: "" });
    const ext = f.name.split(".").pop().toLowerCase();
    read(
      retry
        ? "正在重新识别第 " + (index + 1) + " 页"
        : "正在本机提取 · " + f.name,
      async (signal) => {
        if (f.size > 25 * 1024 * 1024)
          throw Error("文件超过 25 MB，请分批导入");
        const data = ["txt", "md", "markdown"].includes(ext)
          ? [pageOf(await f.text())]
          : await extract(ext, f, signal, retry ? index + 1 : 0);
        if (signal.aborted) return;
        if (data.some((p) => p.text.length > 500000))
          throw Error("超过 50 万字，请拆分后导入");
        if (retry) {
          if (!data[0].text.trim()) throw Error(message);
          change({ ...data[0], checked: false });
          return;
        }
        if (
          !data.some((p) => p.text.trim()) &&
          (hasText || data[0].kind !== "failed")
        )
          throw Error(message);
        patch({ title: f.name, file: f, pages: data, index: 0 });
      },
      (e) => patch({ error: f.name + " · " + e }),
    );
  }
  async function store() {
    const warn = (error) => patch({ error });
    if (saving || busy) return;
    if (mode === "link" && !/^https?:\/\/[^\s]+$/i.test(url.trim()))
      return warn("请填写完整的 http 或 https 地址");
    if (count > 500000) return warn("超过 50 万字，请分批导入");
    const parts = sourceParts(pages);
    if (parts.length > 5000) return warn("最多保存 5000 段，请拆分文件");
    if (!parts.length && !url.trim()) return warn("请添加文字或网页地址");
    lock(true);
    const ok = await save({
      id: uid(),
      scope,
      world: d.world,
      parts,
      published: false,
      title: title.trim() || url.trim() || parts[0].text.slice(0, 20),
      url: url.trim(),
      origin: file?.name || name,
      pages: hasText ? pages : [],
    });
    if (ok) set((old) => ({ ...old, [mode]: blank() }));
    lock(false);
  }
  return (
    <>
      <div className="line">
        <div>
          <h2>导入创作资料</h2>
          <small>先收进素材库，再按事实决定谁能读到。</small>
        </div>
        <div className="examples">
          <button
            onClick={() =>
              sample("月港夜航手记", "月港今夜涨潮，口令是苍蓝织机")
            }
            disabled={!!busy}
          >
            <BookOpen size={16} />
            试用拆分示例
          </button>
          <button
            disabled={!!busy}
            onClick={() => sample("月港纪事 · 灯塔来信", demo)}
          >
            载入示例
          </button>
        </div>
      </div>
      <div className="loreTabs">
        {Object.keys(formats).map((key, i) => {
          const Icon = [Clipboard, FileUp, Link2][i];
          return (
            <button
              key={key}
              disabled={!!busy}
              aria-pressed={mode === key}
              className={mode === key ? "active" : ""}
              onClick={() => tab(key)}
            >
              <Icon size={17} />
              {formats[key]}
            </button>
          );
        })}
      </div>
      {mode === "file" && (
        <>
          <input
            hidden
            ref={input}
            type="file"
            accept=".txt,.md,.markdown,.doc,.docx,.rtf,.pdf,.png,.jpg,.jpeg,.webp,.heic,.tiff"
            onChange={(e) => {
              load(e.target.files[0]);
              e.target.value = "";
            }}
          />
          <button
            className="loreDrop"
            disabled={!!busy}
            onClick={() => input.current.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!busy) load(e.dataTransfer.files[0]);
            }}
          >
            <FileUp />
            {file ? file.name + " · 更换文件" : "选择或拖入文件"}
            <small>TXT、Markdown、Word、PDF、扫描件和图片 · 25 MB 以内</small>
          </button>
        </>
      )}
      {mode === "link" && (
        <>
          <div className="line">
            <input
              disabled={!!busy}
              className="full"
              type="url"
              aria-label="网页地址"
              placeholder="https://…"
              value={url}
              onChange={(e) =>
                patch({
                  url: e.target.value,
                  pages: [pageOf()],
                  index: 0,
                  error: "",
                })
              }
            />
            <button
              className="btn"
              disabled={!!busy || !url.trim()}
              onClick={() =>
                read(
                  "正在读取网页",
                  async (signal) => {
                    patch({ error: "" });
                    const result = await extract("url", url.trim(), signal);
                    if (!result.some((p) => p.text)) throw Error(message);
                    if (!signal.aborted) patch({ pages: result, index: 0 });
                  },
                  (error) => patch({ error }),
                )
              }
            >
              读取正文
            </button>
          </div>
          <small>
            默认只存地址。点击读取才会访问公开网页，也可以直接粘贴正文。
          </small>
        </>
      )}
      {busy && <Progress busy={busy} cancel={cancel} />}
      {error && <div role="alert">{error}。可直接粘贴补录。</div>}
      <div className="importMeta">
        <label>
          资料名称
          <input
            value={title}
            disabled={!!busy}
            placeholder="可选，默认使用文件名或首句"
            onChange={(e) => patch({ title: e.target.value })}
          />
        </label>
        <label>
          归属
          <select
            aria-label="资料用途"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          >
            <option value="world">世界观 · {d.world}</option>
            <option value="character">角色资料 · {d.name}</option>
          </select>
        </label>
      </div>
      {(pages.length > 1 || page.kind !== "text" || file) && (
        <div className="line">
          <select
            aria-label="校对页码"
            value={index}
            onChange={(e) => patch({ index: +e.target.value })}
            disabled={!!busy}
          >
            {pages.map((p, i) => (
              <option key={i} value={i}>
                第 {i + 1} / {pages.length} 页 ·{" "}
                {failed.includes(i)
                  ? "未识别"
                  : p.checked
                    ? "已校对"
                    : p.kind === "ocr"
                      ? "扫描识别 · 待校对"
                      : p.kind === "failed"
                        ? "手动补录"
                        : "已提取"}
              </option>
            ))}
          </select>
          {failed.length > 0 && (
            <button
              className="loreWarn"
              disabled={!!busy}
              onClick={() => patch({ index: failed[0] })}
            >
              还有 {failed.length} 页未识别，仅保存有文字的页
            </button>
          )}
          {file && page.kind === "failed" && !page.text && (
            <button
              className="loreLink"
              disabled={!!busy}
              onClick={() => load(file, true)}
            >
              重试本页
            </button>
          )}
          {pending.length > 0 && (
            <button
              className="loreLink"
              disabled={!!busy}
              onClick={() => patch({ index: pending[0] })}
            >
              {pending.length} 页待校对
            </button>
          )}
        </div>
      )}
      <textarea
        className="loreText"
        disabled={!!busy}
        aria-label="资料正文"
        value={page.text}
        onChange={(e) => change({ text: e.target.value, checked: false })}
        placeholder={
          mode === "paste"
            ? "粘贴故事、设定或 Markdown 文本。存入后可选中一句话，单独设置知情范围。"
            : "可在这里校对或粘贴原文…"
        }
      />
      <div className="line">
        <small>
          {count.toLocaleString()} 字 · {file?.name || name}
        </small>
        {page.kind === "ocr" && (
          <label className="check">
            <input
              type="checkbox"
              checked={!!page.checked}
              onChange={(e) => change({ checked: e.target.checked })}
            />
            本页已校对
          </label>
        )}
      </div>
      <div className="line importFoot">
        <small>
          <LockKeyhole size={14} />
          仅作者可见 · 不改动正式设定
        </small>
        <button
          className="btn primary"
          disabled={
            saving || !!busy || !!pending.length || (!hasText && !url.trim())
          }
          onClick={store}
        >
          {url && !hasText ? "只保存链接" : "存入素材库并预览"}
          <ArrowRight size={17} />
        </button>
      </div>
    </>
  );
}
