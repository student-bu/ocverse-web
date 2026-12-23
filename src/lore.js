import { period, profile, uid, fields } from "./model.js";

export const current = (c) => period(c).versions[0];
export const required = {
  name: "角色名",
  role: "身份",
  personality: "性格",
  story: "经历",
  voice: "说话方式",
};
export const missing = (d) =>
  Object.keys(required)
    .filter((k) => !d[k]?.trim())
    .map((k) => required[k]);
export const room = (c) =>
  c.rooms?.[c.era] || {
    messages: [],
    memories: [],
    corrections: [],
    draft: "",
    sessions: [],
  };
export const setRoom = (c, changes) => ({
  ...c,
  rooms: { ...c.rooms, [c.era]: { ...room(c), ...changes } },
});
export function splitText(text) {
  const sections = [];
  for (const [page, part] of text.split("\f").entries()) {
    let block = "";
    function flush() {
      if (block.trim()) sections.push({ text: block.trim(), page: page + 1 });
      block = "";
    }
    for (const paragraph of part.split(/\n\s*\n|\n(?=#)/)) {
      flush();
      for (const line of paragraph.trim().split(/(?<=[。！？!?\n])/u)) {
        if (block.length + line.length > 440) flush();
        for (let i = 0; i < line.length; i += 440) {
          if (i) flush();
          block += line.slice(i, i + 440);
        }
      }
    }
    flush();
  }
  return sections;
}
export function suggest(text, friends, c) {
  const names = friends.filter((f) =>
    text.toLowerCase().includes(profile(f).name.toLowerCase()),
  );
  const candidates = names.length ? names : [c];
  return Object.fromEntries(
    candidates.map((f) => [
      f.id,
      f.eras.find((e) => text.includes(e.label))?.id || f.era,
    ]),
  );
}
export function splitFact(part, start, end) {
  const text = part.text;
  // A selection can isolate the middle of a sentence. With no selection,
  // use the caret, or offer a punctuation split when the caret is at an edge.
  const pieces =
    start !== end || (start > 0 && start < text.length)
      ? [text.slice(0, start), text.slice(start, end), text.slice(end)]
      : text.split(/[,，；;。！？\n]+/u);
  return pieces
    .map((t) =>
      t
        .trim()
        .replace(/^[，,；;]+|[，,；;]+$/g, "")
        .trim(),
    )
    .filter(Boolean)
    .map((t) => ({
      text: t,
      id: uid(),
      page: part.page,
      original: part.original || text,
      approved: false,
      public: false,
      grants: {},
    }));
}
export function hasRange(p) {
  return !!p.public || Object.values(p.grants || {}).some(Boolean);
}
export function visible(entry, c) {
  if (!entry.approved || !period(c)) return false;
  if (entry.public) return true;
  const start = c.eras.findIndex((e) => e.id === entry.grants?.[c.id]);
  return (
    start >= 0 &&
    start <= c.eras.findIndex((e) => e.id === c.era) &&
    c.eras[start].versions[0].data.world === profile(c).world &&
    (!entry.order?.[c.id] ||
      (c.eras.map((e) => e.id).join("/") + "/").startsWith(
        entry.order[c.id] + "/",
      ))
  );
}
export function authorize(p, people) {
  const grants = {},
    order = {};
  if (!p.public)
    for (const f of people) {
      const start = p.grants?.[f.id];
      if (start && f.eras.some((e) => e.id === start)) {
        grants[f.id] = start;
        order[f.id] = f.eras.map((e) => e.id).join("/");
      }
    }
  return {
    ...p,
    grants,
    order,
    approved: !!p.public || Object.keys(grants).length > 0,
  };
}
export function sectionsFor(all, c) {
  const list = [];
  if (!period(c)) return list;
  for (const owner of all)
    for (const source of owner.sources || []) {
      if (source.world !== profile(c).world || !source.published) continue;
      source.parts.forEach((p, i) => {
        if (visible(p, c))
          list.push({
            text: p.text,
            label: "授权资料 · 第 " + (p.page || 1) + " 页",
            id: source.id + ":" + (p.id || i),
          });
      });
    }
  return list;
}
const terms = (s) => {
  const a = s
    .toLowerCase()
    .replace(
      /(你知道|是什么|为什么|在哪里|什么|怎么|可以|告诉我|一个|我们|那个|吗|呢|了|的|你|我|是|[，。！？、？\s])/gu,
      " ",
    );
  const out = new Set();
  for (const w of a.split(/\s+/)) {
    if (
      (w.length === 1 && !/[谁哪在会有能问说与和及不请好]/.test(w)) ||
      /^[a-z\d]+$/i.test(w)
    )
      out.add(w);
    for (let i = 1; i < w.length; i++) out.add(w.slice(i - 1, i + 1));
  }
  return Array.from(out).filter(Boolean);
};
export function search(list, query, maxChars = 960) {
  const keys = terms(query).slice(0, 128);
  const hits = [];
  for (const section of list) {
    let best = 0,
      snippet = "";
    for (const line of section.text.split(/(?<=[。！？!?\n])/u)) {
      const lower = line.toLowerCase();
      const score = keys.reduce(
        (n, k) => n + (lower.includes(k) ? k.length : 0),
        0,
      );
      if (score > best) {
        best = score;
        snippet = line.trim();
      }
    }
    if (best) hits.push({ ...section, score: best, snippet });
  }
  let left = maxChars;
  const result = [];
  for (const item of hits.sort((a, b) => b.score - a.score)) {
    if (left <= 0 || result.length === 4) break;
    const text =
      item.text.length <= left ? item.text : item.snippet.slice(0, left);
    result.push({ ...item, text, snippet: item.snippet.slice(0, left) });
    left -= text.length;
  }
  return result;
}
export function facts(text) {
  const rows = [];
  /** @type {Array<[string,RegExp]>} */
  const patterns = [
    [
      "发色",
      /(?:天生|生来(?:就是|是)?|头发(?:是|为)?)?([银黑白金棕蓝红紫绿粉])色?(?:的)?(?:长|短|卷|直)?发/g,
    ],
    ["年龄", /(\d{1,3})\s*岁/g],
    ["灯的数量", /([一二两三四五六七八九十\d]+)盏灯/g],
    ["瞳色", /([紫蓝黑金红棕绿灰])色?(?:的)?(?:眼睛|眼眸|瞳)/g],
  ];
  for (const line of String(text).split(/[。！？!，,；;\n]/)) {
    for (const [key, pattern] of patterns) {
      if (key === "发色" && /染|假发|伪装/.test(line)) continue;
      for (const hit of line.matchAll(pattern))
        rows.push({
          key,
          value: hit[1].replace("两", "二"),
          line: line.trim(),
          raw: hit[1],
          phase: line.match(/童年|少年|成年|幼年|老年/)?.[0],
          uncertain: /也许|可能|似乎|据说|传闻|曾经|小时候/.test(line),
        });
    }
  }
  return rows;
}
export function checks(before, after) {
  const rows = [];
  const scan = (obj) =>
    ["age", "appearance", "story", "personality", "voice"].flatMap((k) =>
      facts(k === "age" && obj[k] ? obj[k] + "岁" : obj[k] || "").map((r) => ({
        ...r,
        k,
      })),
    );
  const prior = scan(before),
    now = scan(after);
  for (const a of now) {
    if (
      prior.some(
        (b) =>
          b.k === a.k &&
          b.line === a.line &&
          b.key === a.key &&
          b.value === a.value,
      )
    )
      continue;
    for (const b of [...now, ...prior.filter((b) => b.k === a.k)]) {
      if (
        a.key !== b.key ||
        a.value === b.value ||
        (a.phase && b.phase && a.phase !== b.phase)
      )
        continue;
      const id = [a.key, a.k + a.line, b.k + b.line].join("|");
      if (
        !rows.some(
          (r) =>
            r.id === id ||
            r.id === [a.key, b.k + b.line, a.k + a.line].join("|"),
        )
      )
        rows.push({
          id,
          k: a.k,
          from: b,
          to: a,
          uncertain: a.uncertain || b.uncertain,
          reason:
            a.key +
            (a.uncertain || b.uncertain ? "可能不一致 · 证据不足" : "不一致"),
          old: fields[b.k] + " · " + b.line,
          next: fields[a.k] + " · " + a.line,
        });
    }
  }
  return rows;
}
// Resolve individual clauses. An appended contradiction may leave both
// statements in the proposed profile, while a manual edit may replace one.
export function resolveIssues(data, issues, decisions) {
  const result = { ...data };
  function replace(row, text) {
    if (row.k === "age") {
      result.age = text.replace(/岁$/, "");
      return;
    }
    const value = result[row.k] || "";
    result[row.k] = value
      .replace(row.line, () => text)
      .replace(/(^|[。！？\n])[，,；;。]+/g, "$1")
      .replace(/[，,；;](?=[。！？\n]|$)/g, "")
      .replace(/\n{2,}/g, "\n")
      .trim();
  }
  for (const x of issues) {
    const choice = decisions[x.id];
    if (!choice || choice.mode === "both") continue;
    const { from, to } = x;
    const present =
      from.k === "age"
        ? result.age === from.raw
        : result[from.k]?.includes(from.line);
    if (choice.mode === "old") {
      // Other attributes in the same clause may have separate decisions.
      if (!present && facts(to.line).length > 1 && to.k !== "age") {
        const prior = result[to.k];
        result[to.k] = prior.replace(to.line, () =>
          to.line.replace(to.raw, from.raw),
        );
      } else replace(to, present ? "" : from.line);
    } else {
      if (present) replace(from, "");
      if (choice.mode === "merge") replace(to, choice.text.trim());
    }
  }
  return result;
}
export function answer(c, all, query) {
  const d = profile(c),
    r = room(c),
    v = current(c),
    known = v.known || {};
  if (/^(你好|你是谁|你的名字|你叫什么)[啊呀！。？!?]*$/.test(query)) {
    return {
      text: "我是" + d.name + "，" + (known.role || "很高兴见到你") + "。",
      status: "ok",
      sources: ["角色身份"],
      refs: [],
      version: v.id,
    };
  }
  const entries = Object.entries(known).flatMap(([k, s]) =>
    splitText(s).map((p) => ({ ...p, label: fields[k] || k })),
  );
  const memories = r.memories.filter(
    (m) => !m.off && (!m.world || m.world === d.world),
  );
  const related = search(
    memories.map((m) => ({ ...m, label: "已批准记忆" })),
    query,
  );
  const settingFacts = facts([...Object.values(d), d.age + "岁"].join("\n"));
  for (const m of related) {
    const remembered = facts(m.text);
    const mismatch = settingFacts.find((b) =>
      remembered.some(
        (a) =>
          b.key === a.key &&
          b.value !== a.value &&
          (!a.phase || !b.phase || a.phase === b.phase),
      ),
    );
    if (mismatch)
      return {
        conflict: {
          ...memories.find((x) => x.id === m.id),
          against: mismatch.line,
        },
      };
  }
  const wantsAuthor = /绘制者|作者|谁.{0,6}(画|绘制)|(?:画|绘制).{0,3}谁/.test(
    query,
  );
  const wantsLocation = /在哪|哪里|何处|藏哪|位置/.test(query);
  const secret = query.match(/口令|密码|暗号/)?.[0];
  const hits = search([...related, ...entries, ...sectionsFor(all, c)], query);
  const best = hits.find(({ snippet }) => {
    if (
      secret &&
      (!snippet.includes(secret) || /没有|不知|保密|从未/.test(snippet))
    )
      return false;
    if (wantsAuthor && !/作者|绘制者|画的|绘制|绘于|画了/.test(snippet))
      return false;
    if (
      wantsLocation &&
      !/藏在|存放|位于|放在|收在|存入|在.+[里中楼塔岸港]|位置/.test(snippet)
    )
      return false;
    return true;
  });
  let text = best?.snippet,
    label = best?.label;
  if (text && !secret && /[,，；;]/.test(text)) {
    const clauses = text.split(/[,，；;]/);
    if (clauses.some((t) => /口令|密码|暗号/.test(t))) {
      text = search(
        clauses
          .filter((t) => !/口令|密码|暗号/.test(t))
          .map((text) => ({ text })),
        query,
      )[0]?.snippet;
    }
  }
  if (!text && !wantsAuthor && !secret && !wantsLocation) {
    if (/^(你的?)?(经历|故事|过去)[？?]?$/.test(query)) {
      text = known.story?.slice(0, 240);
      label = fields.story;
    } else if (/发色|头发|长相|外貌/.test(query)) {
      text = known.appearance?.slice(0, 180);
      label = fields.appearance;
    }
  }
  return {
    text: text || "这件事我还不知道。你愿意再告诉我一些线索吗？",
    status: text ? "ok" : "unknown",
    sources: text ? [label] : [],
    refs: text && best?.id ? [best.id] : [],
    version: v.id,
  };
}
export function copyIdea(idea) {
  return {
    id: uid(),
    title: idea.title,
    content: idea.content,
    cat: idea.cat,
    src: idea.src,
    link: idea.link || "",
  };
}
