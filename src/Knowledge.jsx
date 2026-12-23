import React, { useState, useRef } from "react";
import {
  BookOpen,
  FileUp,
  Eye,
  Check,
  MessagesSquare,
  Scissors,
  LockKeyhole,
  Globe2,
  Users,
  ChevronLeft,
  ChevronRight,
  Search,
  Undo2,
  ArrowRight,
} from "lucide-react";
import { Page, useApp, Avatar } from "./Common";
import { profile, period, uid } from "./model";
import {
  suggest,
  search,
  sectionsFor,
  splitFact,
  authorize,
  hasRange,
} from "./lore";
import { ImportSource, LinkReader, sourceParts } from "./ImportSource";

function Reader({ source = null, planned = null }) {
  const { friends, c, all } = useApp();
  const [who, pick] = useState(c.id),
    [when, at] = useState(c.era),
    [query, ask] = useState(""),
    [limit, more] = useState(8);
  const f = friends.find((x) => x.id === who) || c;
  const viewer = {
    ...f,
    era: f.eras.some((e) => e.id === when) ? when : f.era,
  };
  const [live, setLive] = useState(false);
  const library = source
    ? [{ sources: [planned && !live ? planned : source] }]
    : all;
  const entries = sectionsFor(library, viewer);
  const shown = query.trim() ? search(entries, query) : entries.slice(0, limit);
  return (
    <aside className="reader">
      <h3>
        <Eye size={18} />
        {source ? "以角色视角预览" : "知情预览"}
      </h3>
      <small>
        {source ? "仅看这份资料" : "同世界已授权资料 · 本地关键词检索"}
      </small>
      <div className="readerPick">
        <Avatar who={viewer} />
        <select
          aria-label="预览角色"
          value={f.id}
          onChange={(e) => {
            pick(e.target.value);
            at("");
            more(8);
          }}
        >
          {friends.map((x) => (
            <option key={x.id} value={x.id}>
              {profile(x).name}
            </option>
          ))}
        </select>
        <select
          aria-label="预览时期"
          value={viewer.era}
          onChange={(e) => at(e.target.value)}
        >
          {f.eras.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
      </div>
      {planned && (
        <div className="previewSwitch">
          {["确认后", "当前生效"].map((v, i) => (
            <button
              key={v}
              aria-pressed={live === !!i}
              onClick={() => setLive(!!i)}
            >
              {v}
            </button>
          ))}
        </div>
      )}
      {(!source || source.parts.length > 8) && (
        <label className="loreFilter">
          <Search size={17} />
          <input
            placeholder="搜索已知内容"
            value={query}
            onChange={(e) => ask(e.target.value)}
          />
        </label>
      )}
      <div className="seen" aria-live="polite">
        <b>
          {profile(viewer).name} · {period(viewer).label}
        </b>
        <small>
          {query.trim()
            ? "匹配 " + shown.length + " 条，最多 4 条"
            : "可读 " + entries.length + " 条"}
          {planned && !live ? " · 尚未生效" : ""}
        </small>
        {shown.map((x) => (
          <div className="factQuote" key={x.id}>
            {!source && <small>{x.label}</small>}
            <p>{x.text}</p>
          </div>
        ))}
        {!shown.length && (
          <p className="emptySeen">
            {query.trim() ? "没有匹配的原文" : "暂无可读内容"}
          </p>
        )}
        {!query.trim() && entries.length > limit && (
          <button className="loreLink" onClick={() => more(limit + 16)}>
            查看更多
          </button>
        )}
      </div>
    </aside>
  );
}

function FactEditor({ doc, save, notify }) {
  const { c, d, friends, toast } = useApp();
  const [pos, focus] = useState(0),
    [draft, set] = useState(null),
    [busy, wait] = useState(false);
  const ref = useRef(null);
  const parts = draft || doc.parts,
    p = parts[pos];
  const people = friends.filter((f) =>
    f.eras.some((e) => e.versions[0].data.world === doc.world),
  );
  const targets = people;
  const originals = new Set(doc.parts);
  const changed = parts.filter((x) => !originals.has(x));
  const mixed = (x) => /[,，；;。！？\n]\s*\S/u.test(x.text.trim());
  const planned = draft && {
    ...doc,
    published: true,
    parts: parts.map((x) => (originals.has(x) ? x : authorize(x, people))),
  };
  const count = doc.parts.filter((x) => x.approved).length;
  const suggestFor = (x) =>
    suggest(x.text, doc.scope === "character" ? [c] : targets, c);
  const suggestion = p && suggestFor(p);
  const summary = (x) =>
    x.public
      ? "同世界公开"
      : people
          .map((f) => {
            const start = f.eras.find((e) => e.id === x.grants?.[f.id]);
            return start ? profile(f).name + " · " + start.label + "起" : "";
          })
          .filter(Boolean)
          .join("、") || "仅作者";
  const matched = p && people.filter((f) => suggestion[f.id]);
  function change(next) {
    set(next);
    notify(true);
  }
  function patch(props) {
    change(
      parts.map((x) => (x === p ? { ...p, approved: false, ...props } : x)),
    );
  }
  function reset() {
    set(null);
    notify(false);
    focus(Math.min(pos, doc.parts.length - 1));
  }
  function split() {
    const { selectionStart, selectionEnd } = ref.current;
    const pieces = splitFact(p, selectionStart, selectionEnd);
    if (pieces.length < 2)
      return toast("请在正文中选中一部分，或将光标放在拆分位置");
    if (parts.length + pieces.length - 1 > 5000)
      return toast("超过 5000 条，请分批拆分");
    change([...parts.slice(0, pos), ...pieces, ...parts.slice(pos + 1)]);
    toast("已拆为 " + pieces.length + " 条，分别设置知情范围后再确认");
  }
  async function commit(action) {
    if (busy) return;
    const revoke = action === "revoke";
    const next = revoke
      ? doc.parts.map((x) =>
          x === p
            ? { ...p, public: false, grants: {}, approved: false, order: {} }
            : x,
        )
      : action === "approve"
        ? planned.parts
        : parts.map((x) =>
            originals.has(x)
              ? x
              : { ...x, public: false, grants: {}, order: {}, approved: false },
          );
    if (
      next.some((x) => !x.text.trim()) ||
      next.reduce((n, x) => n + x.text.length, 0) > 500000
    )
      return toast("请补全空白事实，总长度不能超过 50 万字");
    if (
      action === "approve" &&
      changed.some((x) => x.public && mixed(x)) &&
      !window.confirm(
        "公开内容含多个分句，同世界所有角色的所有时期都能读到。确定整条公开吗？",
      )
    )
      return;
    wait(true);
    if (
      await save({
        ...doc,
        parts: next,
        published: next.some((x) => x.approved),
      })
    ) {
      set(null);
      notify(false);
      toast(
        revoke
          ? "已撤销，新对话不再引用"
          : action === "approve"
            ? "已确认知情范围"
            : "已存为素材，修改项仅作者可见",
      );
    }
    wait(false);
  }
  const missing =
    doc.pages?.flatMap((x, i) => (!x.text.trim() ? [i + 1] : [])) || [];
  return (
    <>
      <div className="line sourceHead">
        <div>
          <h2>{doc.title}</h2>
          <small>
            {doc.scope === "world" ? doc.world : d.name + " · 角色资料"}　/　
            {doc.origin || "本地资料"}　·　{count} / {doc.parts.length} 条已授权
          </small>
        </div>
        {p && (
          <details>
            <summary>对照原文</summary>
            <p>{doc.pages?.[p.page - 1]?.original || p.original || p.text}</p>
          </details>
        )}
      </div>
      {missing.length > 0 && (
        <small className="loreWarn">
          第 {missing.join("、")} 页未识别。可重新导入，新资料将单独保存。
        </small>
      )}
      {doc.url && (
        <div className="line">
          <small>{doc.url}</small>
          {!p && (
            <LinkReader
              url={doc.url}
              onRead={async (text, pages) => {
                const list = sourceParts(pages);
                if (list.length > 5000) return toast("内容过长，请分批导入");
                if (pages.some((x) => x.kind === "ocr"))
                  return toast("链接包含扫描页，请下载 PDF 后导入并逐页校对");
                await save({ ...doc, parts: list, pages });
              }}
            />
          )}
        </div>
      )}
      {p && (
        <div className="scopeGrid">
          <section className="factTools">
            <div className="factNav">
              <button
                aria-label="上一条"
                disabled={!pos}
                onClick={() => focus(pos - 1)}
              >
                <ChevronLeft size={18} />
              </button>
              <select
                aria-label="选择事实"
                value={pos}
                onChange={(e) => focus(+e.target.value)}
              >
                {parts.map((x, i) => (
                  <option key={x.id || i} value={i}>
                    {i + 1} / {parts.length} ·{" "}
                    {x.approved ? "已授权" : hasRange(x) ? "待确认" : "仅作者"}{" "}
                    · {x.text.slice(0, 20)}
                  </option>
                ))}
              </select>
              <button
                aria-label="下一条"
                disabled={pos === parts.length - 1}
                onClick={() => focus(pos + 1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <textarea
              ref={ref}
              key={pos}
              aria-label="事实正文"
              value={p.text}
              onChange={(e) =>
                patch({
                  id: originals.has(p) ? uid() : p.id,
                  text: e.target.value,
                  original: p.original || p.text,
                  grants: {},
                  public: false,
                  order: {},
                })
              }
            />
            <div className="line">
              <small>
                第 {p.page || 1} 页 ·{" "}
                {mixed(p)
                  ? "建议拆分不同知情范围的分句"
                  : "可框选文字或定位光标拆分"}
              </small>
              <button className="loreLink" onClick={split}>
                <Scissors size={15} />
                拆分事实
              </button>
            </div>
            <h3>谁可以知道这件事？</h3>
            <div className="rangeModes">
              {["仅作者", "指定角色", "同世界公开"].map((label, i) => {
                const Icon = [LockKeyhole, Users, Globe2][i];
                const mode = p.public ? 2 : hasRange(p) ? 1 : 0;
                return (
                  <button
                    key={label}
                    aria-pressed={mode === i}
                    onClick={() =>
                      patch({
                        public: i === 2,
                        grants: i === 1 ? suggestion : {},
                        order: {},
                      })
                    }
                  >
                    <Icon size={15} />
                    {label}
                  </button>
                );
              })}
            </div>
            {p.public ? (
              <small className="loreWarn">
                同世界所有角色、所有时期都能读到这条原文。
              </small>
            ) : (
              <>
                <div className="loreGrants">
                  {targets.map((f) => (
                    <label key={f.id}>
                      {profile(f).name}
                      <select
                        aria-label={profile(f).name + " 知情范围"}
                        value={p.grants?.[f.id] || ""}
                        onChange={(e) =>
                          patch({
                            grants: { ...p.grants, [f.id]: e.target.value },
                          })
                        }
                      >
                        <option value="">不可见</option>
                        {f.eras
                          .filter((e) => e.versions[0].data.world === doc.world)
                          .map((e) => (
                            <option key={e.id} value={e.id}>
                              从{e.label}起
                            </option>
                          ))}
                      </select>
                    </label>
                  ))}
                </div>
                {!p.approved && !draft && hasRange(p) && (
                  <button className="loreLink" onClick={() => patch({})}>
                    预览这条建议
                  </button>
                )}
                {!hasRange(p) && (
                  <small>
                    本地建议 · {summary({ grants: suggestion })}（
                    {matched.some((x) => p.text.includes(profile(x).name))
                      ? "正文提及角色"
                      : "按当前角色与时期"}
                    ）　
                    <button
                      className="loreLink"
                      onClick={() => patch({ grants: suggestion })}
                    >
                      采用建议
                    </button>
                  </small>
                )}
              </>
            )}
            {p.approved && (
              <div className="line">
                <small>已生效 · {summary(p)}</small>
                <button
                  disabled={busy || !!draft}
                  title={draft ? "请先保存或放弃其他修改" : ""}
                  className="loreLink"
                  onClick={() => commit("revoke")}
                >
                  <Undo2 size={15} />
                  撤销授权
                </button>
              </div>
            )}
          </section>
          <Reader source={doc} planned={planned} />
        </div>
      )}
      {doc.world !== d.world && (
        <div className="loreWarn">这份资料属于其他世界，无法在此重新授权。</div>
      )}
      {draft ? (
        <>
          <div className="scopeSummary">
            {changed.map((x) => (
              <div key={x.id || parts.indexOf(x)}>
                <span>{x.text}</span>
                <b>{summary(x)}</b>
              </div>
            ))}
          </div>
          <div className="loreButtons">
            <button className="loreLink" disabled={busy} onClick={reset}>
              放弃修改
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() => commit("private")}
            >
              仅保存素材
            </button>
            <button
              className="btn primary"
              disabled={
                busy || doc.world !== d.world || !changed.some(hasRange)
              }
              onClick={() => commit("approve")}
            >
              <Check size={16} />
              确认知情范围
            </button>
          </div>
        </>
      ) : (
        parts.length > 1 &&
        count < doc.parts.length && (
          <div className="line">
            <small>未确认的建议不会用于对话</small>
            <button
              className="loreLink"
              onClick={() =>
                change(
                  parts.map((x) =>
                    x.approved
                      ? x
                      : { ...x, grants: suggestFor(x), public: false },
                  ),
                )
              }
            >
              预览全部未授权建议 <ArrowRight size={15} />
            </button>
          </div>
        )
      )}
    </>
  );
}
export function Knowledge() {
  const { c, d, era, open, update, toast } = useApp();
  const docs = c.sources || [];
  const [id, select] = useState(docs[0]?.id || "import"),
    [dirty, notify] = useState(false);
  const doc = docs.find((x) => x.id === id);
  function leave(page) {
    if (!dirty || window.confirm("范围修改尚未保存，确定放弃并离开吗？"))
      open(page);
  }
  function show(next) {
    if (next === id) return;
    if (dirty && !window.confirm("还没有保存修改，确定放弃本次范围调整吗？"))
      return;
    notify(false);
    select(next);
  }
  async function save(record) {
    const exists = docs.some((x) => x.id === record.id);
    const sources = exists
      ? docs.map((x) => (x.id === record.id ? record : x))
      : [record, ...docs];
    if (!(await update({ ...c, sources }))) return false;
    select(record.id);
    if (!exists)
      toast(
        record.parts.length
          ? "已存入素材库，当前仅作者可见"
          : "已保存链接，尚未读取正文",
      );
    return true;
  }
  return (
    <Page
      title="设定资料库"
      action={
        <div className="line">
          <button className="btn" onClick={() => leave("ideas")}>
            灵感画布
          </button>
          <button className="btn primary" onClick={() => leave("chat")}>
            <MessagesSquare size={16} />
            角色对话
          </button>
        </div>
      }
    >
      <div className="loreWrap">
        <aside className="panel loreNav">
          <div className="loreOwner">
            <Avatar who={c} />
            <div>
              <h2>{d.name}</h2>
              <small>
                {d.world} · {era.label}
              </small>
            </div>
          </div>
          <button
            className={id === "import" ? "active" : ""}
            onClick={() => show("import")}
          >
            <FileUp size={17} />
            导入资料
          </button>
          <button
            className={id === "search" ? "active" : ""}
            onClick={() => show("search")}
          >
            <Eye size={17} />
            知情预览
          </button>
          <h4>我的资料　{docs.length}</h4>
          {docs.map((o) => (
            <button
              className={id === o.id ? "active" : ""}
              key={o.id}
              onClick={() => show(o.id)}
            >
              <BookOpen size={16} />
              <span>{o.title}</span>
            </button>
          ))}
          {!docs.length && <small>导入后在这里管理知情范围</small>}
        </aside>
        <section hidden={id !== "import"} className="panel loreMain">
          <ImportSource save={save} />
        </section>
        {id === "search" && (
          <section className="panel loreMain">
            <Reader />
          </section>
        )}
        {doc && (
          <section key={doc.id} className="panel loreMain">
            <FactEditor doc={doc} save={save} notify={notify} />
          </section>
        )}
      </div>
    </Page>
  );
}
