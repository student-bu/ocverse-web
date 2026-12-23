import React, { useState } from "react";
import { Modal, useApp } from "./Common";
import { uid, revision, fields } from "./model";
import { current, room, setRoom } from "./lore";
import { Review } from "./Review";

export function MemoryPanel({ close, proposal, conflict, resolve, source }) {
  const { c, d, era, update, toast } = useApp();
  const r = room(c);
  const [item, pick] = useState(conflict || null);
  const [text, set] = useState(conflict?.text || proposal || "");
  const saving = React.useRef(false);
  async function change(id, off = false) {
    if (saving.current) return;
    saving.current = true;
    const m = {
      character: c.id,
      era: c.era,
      world: d.world,
      message: id ? item?.message : source?.id,
      original: id ? item?.original : source?.text,
      originVersion: item?.originVersion || source?.version || current(c).id,
      id: id || uid(),
      text: text.trim(),
      off,
      version: current(c).id,
    };
    const memories = id
      ? r.memories.map((a) =>
          a.id === id ? (off ? { ...a, off: true } : m) : a,
        )
      : [m, ...r.memories];
    const next = setRoom(c, { memories });
    if (await update(next)) {
      toast(off ? "已撤销记忆" : "已保存到本期记忆");
      close();
      if (conflict) resolve(next, undefined, next);
    }
    saving.current = false;
  }
  return (
    <Modal title={conflict ? "这条记忆和设定有冲突" : "长期记忆"} close={close}>
      <div className="loreStack">
        <small>
          {d.name} · {era.label}　仅限本时期使用
        </small>
        {conflict && (
          <p className="loreWarn">
            请先处理记忆冲突。仅暂停相关问题。
            <br />
            记忆 · {conflict.text}
            <br />
            本期设定 · {conflict.against}
          </p>
        )}
        {conflict && (
          <div className="loreButtons">
            <button
              className="btn"
              onClick={() => {
                close();
                resolve(
                  setRoom(c, {
                    memories: r.memories.filter((m) => m.id !== item.id),
                  }),
                );
              }}
            >
              本轮按设定
            </button>
            <button
              className="btn"
              onClick={() => {
                close();
                resolve(null, item.text);
              }}
            >
              本轮按记忆
            </button>
          </div>
        )}
        {(item?.original || (!item && source?.text)) && (
          <div className="loreSample">
            <small>提议来源 · 会话原句</small>
            <p>{item?.original || source.text}</p>
          </div>
        )}
        <label>
          {item ? "编辑记忆" : source ? "记忆建议 · 本地模拟" : "新增本期记忆"}
          <textarea
            value={text}
            maxLength={1000}
            placeholder="发起一次对话后，可在这里确认要记住的事。"
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <div className="loreButtons">
          {!item && (
            <button className="btn" onClick={close}>
              忽略
            </button>
          )}
          {item && (
            <button className="btn" onClick={() => change(item.id, true)}>
              撤销记忆
            </button>
          )}
          <button
            disabled={!text.trim()}
            className="btn primary"
            onClick={() => change(item?.id)}
          >
            {item ? "确认修改" : "确认记住"}
          </button>
        </div>
        {!conflict &&
          r.memories
            .filter((m) => !m.off)
            .map((m) => (
              <div className="loreSample" key={m.id}>
                <p>{m.text}</p>
                <div className="line">
                  <button
                    className="loreLink"
                    onClick={() => {
                      pick(m);
                      set(m.text);
                    }}
                  >
                    编辑
                  </button>
                  <button onClick={() => change(m.id, true)}>撤销记忆</button>
                </div>
              </div>
            ))}
      </div>
    </Modal>
  );
}
export function Correction({ close, last }) {
  const { c, d, era, update, toast } = useApp();
  const r = room(c);
  const choices = React.useRef({});
  const [text, set] = useState(""),
    [field, target] = useState("personality"),
    [review, inspect] = useState(null);
  async function apply(grant, data, decisions) {
    const { draft } = review;
    if (draft.version !== current(c).id) {
      toast("设定已更新，请重新生成草稿");
      return;
    }
    const next = revision(
      c,
      data,
      "对话纠偏 · " + fields[draft.field],
      undefined,
      decisions,
    );
    for (const key of Object.keys(fields)) {
      if (data[key] === d[key]) continue;
      if (grant) current(next).known[key] = data[key];
      else if (data[key]?.startsWith(d[key]) && current(c).known?.[key])
        current(next).known[key] = current(c).known[key];
    }
    if (
      await update(
        setRoom(next, {
          corrections: r.corrections.filter((x) => x.id !== draft.id),
        }),
      )
    ) {
      toast("已保存新版本");
      close();
    } else return false;
  }
  function preview(draft) {
    choices.current = {};
    const data = {
      ...d,
      [draft.field]: [d[draft.field], draft.text].filter(Boolean).join("\n"),
    };
    inspect({ draft, data });
  }
  async function make() {
    const draft = {
      message: last?.id,
      original: last?.text,
      character: c.id,
      era: c.era,
      id: uid(),
      text: text.trim(),
      field,
      version: current(c).id,
    };
    if (await update(setRoom(c, { corrections: [draft, ...r.corrections] }))) {
      set("");
      preview(draft);
    }
  }
  if (review)
    return (
      <Review
        c={c}
        cache={choices}
        origin="对话纠偏"
        data={review.data}
        close={() => inspect(null)}
        done={apply}
      />
    );
  return (
    <Modal title="纠正回复" close={close}>
      <div className="loreStack">
        <small>
          {d.name} · {era.label}　保存草稿不会改变正式设定
        </small>
        {last && (
          <div className="loreSample">
            <small>待纠正的回复</small>
            <p>{last.text}</p>
          </div>
        )}
        <select
          value={field}
          aria-label="纠正栏目"
          onChange={(e) => target(e.target.value)}
        >
          {["personality", "voice", "appearance", "story"].map((k) => (
            <option key={k} value={k}>
              {fields[k]}
            </option>
          ))}
        </select>
        <textarea
          value={text}
          placeholder="写下更符合角色的设定…"
          onChange={(e) => set(e.target.value)}
        />
        <button className="btn primary" disabled={!text.trim()} onClick={make}>
          生成设定草稿
        </button>
        {r.corrections.map((x) => (
          <div className="loreSample" key={x.id}>
            <small>{fields[x.field]} · 待确认</small>
            {x.original && (
              <details>
                <summary>对应回复</summary>
                <p>{x.original}</p>
              </details>
            )}
            <p>{x.text}</p>
            <div className="line">
              <button
                onClick={() => {
                  set(x.text);
                  target(x.field);
                }}
              >
                基于此稿再写
              </button>
              <button
                onClick={() =>
                  update(
                    setRoom(c, {
                      corrections: r.corrections.filter((y) => y.id !== x.id),
                    }),
                  )
                }
              >
                丢弃草稿
              </button>
              <button
                className="loreLink"
                onClick={() => preview({ ...x, version: current(c).id })}
              >
                对照当前版本预览
              </button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
