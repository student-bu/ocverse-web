import React, { useState, useRef } from "react";
import { fields, period, profile } from "./model";
import { checks, resolveIssues } from "./lore";
import { Modal } from "./Common";

export function Review({
  c,
  data,
  close,
  done,
  fresh = false,
  origin = "手工编辑",
  extra = null,
  cache = null,
}) {
  const old = fresh ? {} : profile(c);
  const [decisions, set] = useState(() => cache?.current || {}),
    [preview, show] = useState(false),
    [grant, allow] = useState(false),
    [busy, lock] = useState(false),
    [error, warn] = useState("");
  const writing = useRef(false);
  let issues;
  try {
    issues = checks(old, data);
  } catch {
    return (
      <Modal title="检查未完成" close={close}>
        <p>没能完成检查，草稿已保留。</p>
        <div className="loreButtons">
          <button className="btn" onClick={close}>
            返回编辑
          </button>
          <button className="btn primary" onClick={() => set({ ...decisions })}>
            重试检查
          </button>
        </div>
      </Modal>
    );
  }
  const review = issues.length > 0 && !preview;
  const result = resolveIssues(data, issues, decisions);
  const changed = Object.keys(fields).filter((k) => old[k] !== result[k]);
  const ready = issues.every(
    (x) =>
      decisions[x.id] &&
      (decisions[x.id].mode !== "merge" || decisions[x.id].text.trim()),
  );
  async function save() {
    if (writing.current || !ready) return;
    writing.current = true;
    lock(true);
    const applied = Object.fromEntries(
      issues.map((x) => [x.id, decisions[x.id]]),
    );
    try {
      if ((await done(grant, result, applied)) === false)
        warn("保存未完成。请核对最新版本后重新预览。");
    } finally {
      writing.current = false;
      lock(false);
    }
  }
  return (
    <Modal
      key={review ? "review" : "diff"}
      wide
      title={review ? "逐项核对设定" : "确认设定改动"}
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="loreStack">
        <small>
          {data.name} · {fresh ? "初始设定" : period(c).label} · {origin} ·{" "}
          {review ? issues.length + " 处待核对" : changed.length + " 项改动"}
        </small>
        {review ? (
          <>
            <small className="loreWarn">
              本地规则仅核对发色、瞳色、年龄和灯数。每项选择后，可查看合并结果。
            </small>
            {issues.map((x) => {
              const choice = decisions[x.id];
              const pick = (mode, text = x.to.line) => {
                const next = { ...decisions, [x.id]: { mode, text } };
                if (cache) cache.current = next;
                set(next);
              };
              return (
                <div className="loreSample" key={x.id}>
                  <b>{x.reason}</b>
                  <p>
                    <small>已有内容　</small>
                    {x.old}
                  </p>
                  <p>
                    <small>拟写入　　</small>
                    {x.next}
                  </p>
                  <div className="issueActions">
                    {[
                      ["old", "保留原文"],
                      ["new", "采用新文"],
                      ["merge", "手动合并"],
                      ...(x.uncertain ? [["both", "确认保留疑点"]] : []),
                    ].map(([key, title]) => (
                      <button
                        key={key}
                        aria-pressed={choice?.mode === key}
                        onClick={() => pick(key)}
                      >
                        {title}
                      </button>
                    ))}
                  </div>
                  {choice?.mode === "merge" && (
                    <textarea
                      aria-label="合并后的原句"
                      value={choice.text}
                      onChange={(e) => pick("merge", e.target.value)}
                    />
                  )}
                </div>
              );
            })}
          </>
        ) : (
          <>
            {issues.map((x) => (
              <small key={x.id}>
                {x.reason} ·{" "}
                {
                  {
                    old: "保留原文",
                    new: "采用新文",
                    merge: "手动合并",
                    both: "已确认保留疑点",
                  }[decisions[x.id]?.mode]
                }
              </small>
            ))}
            {changed.map((k) => (
              <div key={k} className="loreSample">
                <small>{fields[k]}</small>
                {old[k] && <p className="loreBefore">{old[k]}</p>}
                <p>{result[k] || "清空"}</p>
              </div>
            ))}
            {extra}
            {changed.length > 0 && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={grant}
                  onChange={(e) => allow(e.target.checked)}
                />
                同时让{fresh ? "初始设定" : period(c).label}的 {data.name}{" "}
                知道上述变更栏目的完整内容
              </label>
            )}
            <small>
              保存只更新本期档案。未勾选时不会新增知情权限或长期记忆。
            </small>
            {error && <span role="alert">{error}</span>}
          </>
        )}
        <div className="loreButtons">
          <button className="btn" disabled={busy} onClick={close}>
            返回编辑
          </button>
          {review ? (
            <button
              className="btn primary"
              disabled={!ready}
              onClick={() => show(true)}
            >
              预览全部改动
            </button>
          ) : (
            <>
              {!!issues.length && (
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => {
                    allow(false);
                    show(false);
                  }}
                >
                  重新核对
                </button>
              )}
              <button className="btn primary" disabled={busy} onClick={save}>
                确认并保存
              </button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
