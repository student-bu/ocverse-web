import React, { useRef, useState, useEffect } from "react";
import { Download, Copy, ArrowRight, Lock } from "lucide-react";
import { Page, Art, Modal, Toggle, useApp, read, save } from "./Common";
import { svg, fields, snapshot, revision, uid } from "./model";
export function History() {
  const { c, era, d, update, toast } = useApp(),
    versions = era.versions;
  const [selected, set] = useState(versions[1]?.id || versions[0].id),
    [ask, confirm] = useState(false);
  const v = versions.find((v) => v.id === selected) || versions[0],
    cur = v === versions[0],
    changes = Object.keys(fields).filter((k) => v.data[k] !== d[k]);
  function restore() {
    update(revision(c, v.data, "恢复 · " + v.title, v.known || {}));
    confirm(false);
    toast("已恢复，并新增一条历史记录");
  }
  return (
    <Page title="修改历史">
      <div className="split versions">
        <section className="panel padded">
          <h3>全部版本</h3>
          <div className="timeline">
            {versions.map((x, i) => (
              <button
                key={x.id}
                onClick={() => set(x.id)}
                className={v === x ? "chosen" : ""}
              >
                <img src={v === x ? svg.now : svg.past} alt="" />
                <div>
                  {x.title}
                  <small>
                    {new Date(x.time).toLocaleString("zh-CN", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </small>
                </div>
                {!i && <small>当前</small>}
              </button>
            ))}
          </div>
        </section>
        <section className="panel padded compare">
          <div className="line">
            <h2>{cur ? "当前版本" : "与当前版本对比"}</h2>
            <small>{era.label}</small>
          </div>
          {!cur && !changes.length && (
            <p className="sub">此版本与当前设定相同。</p>
          )}
          {(cur ? Object.keys(fields) : changes).map((k) => (
            <div key={k}>
              <h3>{fields[k]}</h3>
              <div className="comparePair">
                {!cur && (
                  <>
                    <p>{v.data[k] || "未填写"}</p>
                    <ArrowRight size={20} />
                  </>
                )}
                <p>{d[k] || "未填写"}</p>
              </div>
            </div>
          ))}
          <footer>
            <small>恢复后会新增一个版本，当前记录仍可找回。</small>
            <button
              className="btn primary"
              disabled={cur || !changes.length}
              onClick={() => confirm(true)}
            >
              恢复此版本
            </button>
          </footer>
        </section>
      </div>
      {ask && (
        <Modal title="恢复这个版本？" close={() => confirm(false)}>
          <p>
            {v.title} · {era.label}
          </p>
          <div className="line">
            <button className="btn" onClick={() => confirm(false)}>
              取消
            </button>
            <button className="btn primary" onClick={restore}>
              确认恢复
            </button>
          </div>
        </Modal>
      )}
    </Page>
  );
}
function Document({ data, color = null }) {
  return (
    <article className="document">
      {data.name && (
        <div className="owner">
          <Art
            className="avatar"
            src={data.cover}
            tile={data.tile}
            alt={data.name}
          />
          <div>
            <h2>{data.name}</h2>
            <small>
              {[data.role, data.age && data.age + " 岁", data.world, data.era]
                .filter(Boolean)
                .join("　")}
            </small>
          </div>
        </div>
      )}
      {color && (
        <div className="swatches">
          {[color, "#e9e4ff", "#7d76b3", "#353257", "#191931"].map((c, i) => (
            <i key={i} style={{ background: c }} title={c} />
          ))}
        </div>
      )}
      {["appearance", "personality", "story", "related"].map(
        (k) =>
          data[k] && (
            <section key={k}>
              <h3>{fields[k] || "人物关系"}</h3>
              <p>
                {k === "related"
                  ? data[k].join("、") || "暂无关联角色"
                  : data[k]}
              </p>
            </section>
          ),
      )}
      {data.pics?.length > 0 && (
        <section>
          <h3>角色设定图</h3>
          <div className="previewPics">
            {data.pics.map((pic, i) => (
              <figure key={i}>
                <Art src={pic.src} alt={pic.title} />
                <figcaption>{pic.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
/** @type {[string, string, number[]][]} */
const presets = [
  ["画师约稿", "外貌、配色与设定图", [1, 1, 1, 0, 0]],
  ["介绍给朋友", "角色简介、性格与代表图", [1, 1, 0, 0, 0]],
  ["同人写作", "完整设定、经历与人物关系", [1, 1, 0, 1, 1]],
];
function download(blob, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
async function asData(src) {
  if (!src || src.startsWith("data:")) return src;
  const res = await fetch(src);
  if (!res.ok) throw Error("图片未下载");
  const blob = await res.blob();
  return new Promise((ok, err) => {
    let fr = new FileReader();
    fr.onload = () => ok(fr.result);
    fr.onerror = err;
    fr.readAsDataURL(blob);
  });
}
export function ExportPage() {
  const { c, all, look, era, toast } = useApp(),
    [use, set] = useState(0),
    [format, pick] = useState("PDF");
  const data = snapshot(c, all, presets[use][2]);
  if (use === 0) {
    delete data.personality;
    data.theme = look.tone;
  }
  async function exportData() {
    if (format === "PDF") return window.print();
    try {
      const copy = { ...data, cover: await asData(data.cover) };
      if (data.pics)
        copy.pics = await Promise.all(
          data.pics.map(async (p) => ({ ...p, src: await asData(p.src) })),
        );
      download(
        new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" }),
        data.name + "-" + presets[use][0] + ".json",
      );
    } catch {
      toast("导出失败，请重新尝试");
    }
  }
  return (
    <Page title="导出档案">
      <div className="split exports">
        <aside className="panel padded">
          <h3>选择用途</h3>
          {presets.map(([t, cap], i) => (
            <button
              key={t}
              className={"preset " + (use === i ? "chosen" : "")}
              onClick={() => set(i)}
            >
              <div>
                {t}
                <small>{cap}</small>
              </div>
              <img src={use === i ? svg.yes : svg.no} alt="" />
            </button>
          ))}
          <div className="line">
            文件格式
            <select
              aria-label="文件格式"
              value={format}
              onChange={(e) => pick(e.target.value)}
            >
              <option value="PDF">PDF 文档</option>
              <option value="JSON">JSON 数据</option>
            </select>
          </div>
          <p className="sub">
            只导出当前生效的{era.label}设定。
            {format === "PDF" && "请在打印对话框选择存储为 PDF。"}
          </p>
          <button className="primary btn full" onClick={exportData}>
            <Download size={18} />
            导出 {format}
          </button>
        </aside>
        <section className="panel padded output">
          <h3>档案预览</h3>
          <Document data={data} color={data.theme} />
        </section>
      </div>
    </Page>
  );
}
export function Share() {
  const { c, all, toast } = useApp(),
    [chosen, set] = useState([true, true, true, false, false]),
    [days, expire] = useState(7),
    [url, link] = useState(""),
    preview = useRef(null);
  const data = snapshot(c, all, chosen);
  async function create() {
    try {
      const key = uid();
      await save("share:" + key, {
        expires: Date.now() + days * 86400000,
        data,
      });
      link(location.href.split("#")[0] + "#guest/" + key);
    } catch {
      toast("创建失败，请检查本地存储空间");
    }
  }
  async function file() {
    try {
      const doc = preview.current.querySelector("article").cloneNode(true);
      await Promise.all(
        [...doc.querySelectorAll("img")].map(async (img) => {
          img.src = await asData(img.src);
        }),
      );
      const html =
        '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>OCverse · 角色档案</title><style>body{background:#101021;color:#f5f4ff;max-width:820px;margin:auto;padding:6vw;font:17px/1.8 system-ui;overflow-wrap:anywhere}h2{margin:0;font-size:38px}small,h3{color:#c5bafa}.avatar{display:block;position:relative;overflow:hidden;width:160px;height:190px;border-radius:24px}.avatar img{position:absolute;width:100%;height:100%;object-fit:cover;object-position:top}p{white-space:pre-line}.previewPics{display:flex;gap:12px;flex-wrap:wrap}figure{margin:0;width:calc(50% - 8px)}figure img{width:100%;border-radius:18px}</style>' +
        doc.outerHTML +
        "</html>";
      download(
        new Blob([html], { type: "text/html" }),
        "OCverse-角色档案.html",
      );
    } catch {
      toast("生成失败，请重试");
    }
  }
  const disabled = !chosen.some(Boolean);
  return (
    <Page title="分享角色">
      <div className="split shareGrid">
        <aside className="panel padded">
          <h3>选择对方能看到的内容</h3>
          {["角色简介", "外貌与性格", "角色设定图", "角色经历", "人物关系"].map(
            (t, i) => (
              <div className="line setting" key={t}>
                {t}
                <Toggle
                  label={t}
                  checked={chosen[i]}
                  onChange={(on) => {
                    set(chosen.map((v, j) => (j === i ? on : v)));
                    link("");
                  }}
                />
              </div>
            ),
          )}
          <p className="sub">
            <Lock size={14} /> 灵感草稿、对话和修改历史始终私密。
          </p>
          <div className="line">
            本机预览有效期
            <select
              aria-label="有效期"
              value={days}
              onChange={(e) => {
                expire(+e.target.value);
                link("");
              }}
            >
              {[1, 7, 30].map((i) => (
                <option key={i} value={i}>
                  {i} 天
                </option>
              ))}
            </select>
          </div>
          <p className="sub">
            链接只在本机当前浏览器有效。发给朋友请下载独立网页，文件没有有效期。
          </p>
          <div className="line">
            <button className="btn" disabled={disabled} onClick={create}>
              生成本机链接
            </button>
            <button className="primary btn" disabled={disabled} onClick={file}>
              <Download size={17} />
              下载分享页
            </button>
          </div>
          {url && (
            <p className="line">
              <a target="_blank" rel="noreferrer" href={url}>
                打开访客预览 ↗
              </a>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    toast("已复制本机链接");
                  } catch {
                    toast("请右键复制预览链接");
                  }
                }}
              >
                <Copy size={16} />
                复制链接
              </button>
            </p>
          )}
        </aside>
        <section className="panel padded" ref={preview}>
          <h3>访客预览</h3>
          {disabled ? (
            <p className="sub">请选择要展示的内容</p>
          ) : (
            <Document data={data} />
          )}
        </section>
      </div>
    </Page>
  );
}
export function Guest() {
  const { id } = useApp(),
    [record, set] = useState(null);
  useEffect(() => {
    read("share:" + id).then((r) =>
      set(r && r.expires > Date.now() ? r : false),
    );
  }, [id]);
  return (
    <div className="page guestPage">
      <section className="panel padded">
        {record ? (
          <Document data={record.data} />
        ) : record === false ? (
          "此预览已过期或不属于当前浏览器。"
        ) : (
          "正在打开预览…"
        )}
      </section>
    </div>
  );
}
