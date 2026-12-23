import test from "node:test";
import assert from "node:assert/strict";
import { seed, profile, revision, archive, period } from "../src/model.js";
import {
  answer,
  authorize,
  checks,
  current,
  resolveIssues,
  room,
  sectionsFor,
  setRoom,
  splitFact,
  visible,
} from "../src/lore.js";
import { fuseInto } from "../src/boardModel.js";

const story = "月港今夜涨潮，口令是苍蓝织机";
const source = (owner, parts) => ({
  ...owner,
  sources: [
    {
      id: "log",
      world: profile(owner).world,
      published: true,
      title: "秘密口令是苍蓝织机",
      parts,
    },
  ],
});

test("框选和标点拆分均清空旧授权，保留页码与原句", () => {
  const before = {
    text: story,
    page: 4,
    public: true,
    approved: true,
    grants: { kai: "start" },
  };
  for (const parts of [
    splitFact(before, 0, 0),
    splitFact(before, 7, story.length),
    splitFact(before, 6, 6),
  ]) {
    assert.deepEqual(
      parts.map((x) => x.text),
      ["月港今夜涨潮", "口令是苍蓝织机"],
    );
    assert(
      parts.every(
        (x) => !x.approved && !x.public && x.original === story && x.page === 4,
      ),
    );
    assert.notEqual(parts[0].id, parts[1].id);
  }
  assert.equal(before.approved, true);
});

test("同一批事实的知情预览、新回答、来源和撤销共用读取边界", () => {
  const [luna, kai] = seed(),
    teen = { ...luna, era: luna.eras[0].id };
  const [a, b] = splitFact({ text: story, page: 2 }, 0, 0);
  const publicRow = authorize({ ...a, public: true }, [luna, kai]);
  const proposal = { ...b, grants: { luna: luna.era } };
  const secret = authorize(proposal, [luna, kai]);
  const all = [source(luna, [publicRow, secret]), kai];
  for (const viewer of [kai, teen, luna]) {
    const known = viewer === luna;
    assert.equal(sectionsFor(all, viewer).length, known ? 2 : 1);
    assert.equal(answer(viewer, all, "月港今夜会涨潮吗？").text, a.text);
    const result = answer(viewer, all, "口令是什么？");
    assert.equal(result.status, known ? "ok" : "unknown");
    if (!known)
      assert.doesNotMatch(
        JSON.stringify([result, sectionsFor(all, viewer)]),
        /苍蓝织机/,
      );
    else assert.equal(result.text, b.text);
  }
  const revoked = [source(luna, [publicRow, proposal])];
  const past = setRoom(luna, { messages: [answer(luna, all, "口令是什么？")] });
  assert.equal(answer(past, revoked, "口令是什么？").status, "unknown");
  assert.equal(
    answer(
      past,
      [source(luna, [publicRow, { ...proposal, text: "口令是落日" }])],
      "口令是什么？",
    ).status,
    "unknown",
  );
});

test("起始时期或时期顺序失效时关闭授权，跨世界不可引用", () => {
  const [luna] = seed();
  const entry = authorize({ text: "月港", grants: { luna: luna.era } }, [luna]);
  assert(!visible(entry, { ...luna, eras: [...luna.eras].reverse() }));
  assert(!visible({ ...entry, public: true }, { ...luna, era: "missing" }));
  const elsewhere = revision(luna, { ...profile(luna), world: "雾林" }, "迁移");
  assert.equal(sectionsFor([source(luna, [entry])], elsewhere).length, 0);
  assert(!authorize({ grants: { luna: "removed" } }, [luna]).approved);
});

test("追问绘制者不能用星图存放地点回答，未知回复没有引用", () => {
  const [luna] = seed();
  const result = answer(
    luna,
    [
      source(luna, [
        { text: "星图藏在北岸铜匣。", approved: true, public: true },
      ]),
    ],
    "星图的绘制者是谁？",
  );
  assert.equal(result.status, "unknown");
  assert.deepEqual(result.sources, []);
  assert.deepEqual(result.refs, []);
});

test("发色保留、灯数采用，合并预览与一次写入一致", () => {
  const [luna] = seed();
  const before = {
    ...profile(luna),
    appearance: "天生银发。",
    story: "港口有两盏灯。",
  };
  const proposed = {
    ...before,
    appearance: "天生黑发。",
    story: "港口有一盏灯。",
  };
  const issues = checks(before, proposed);
  assert.equal(issues.length, 2);
  const choices = Object.fromEntries(
    issues.map((x) => [x.id, { mode: x.k === "appearance" ? "old" : "new" }]),
  );
  const resolved = resolveIssues(proposed, issues, choices);
  assert.deepEqual(resolved, { ...before, story: proposed.story });
  const saved = revision(luna, resolved, "批量核对", undefined, choices);
  assert.equal(period(saved).versions.length, period(luna).versions.length + 1);
  assert.deepEqual(current(saved).decisions, choices);
  assert.deepEqual(profile(saved), resolved);
});

test("传闻可确认保留，明确的不同时期允许并存", () => {
  const before = { appearance: "童年是银发。" };
  assert.equal(
    checks(before, { appearance: "童年是银发。成年是黑发。" }).length,
    0,
  );
  const after = { appearance: "童年是银发。据说是黑发。" };
  const issues = checks(before, after);
  assert(issues[0].uncertain);
  assert.deepEqual(
    resolveIssues(after, issues, { [issues[0].id]: { mode: "both" } }),
    after,
  );
  assert.equal(
    resolveIssues(after, issues, {
      [issues[0].id]: { mode: "merge", text: "成年染黑。" },
    }).appearance,
    "成年染黑。",
  );
});

test("融合改写保留素材原文，未授权时对话不能从档案读取改写", () => {
  const [luna] = seed();
  const idea = { ...luna.ideas[0], content: "港口的钟响起。" };
  const saved = archive(luna, idea);
  const edited = [
    {
      id: "one",
      source: idea.id,
      tag: "背景",
      text: "绿松石藏在旧船坞。",
      keep: true,
    },
  ];
  const next = fuseInto(saved, edited);
  assert.equal(next.ideas[0].content, idea.content);
  assert(profile(next).story.includes("绿松石"));
  assert.equal(answer(next, [next], "绿松石在哪里？").status, "unknown");
});

test("本期消息、长期记忆和两份纠偏草稿独立，另一时期不可读", () => {
  const [luna] = seed();
  const c = setRoom(luna, {
    draft: "夜航",
    corrections: [
      { id: "x", text: "云杉" },
      { id: "y", text: "白桦" },
    ],
    memories: [{ id: "m", text: "雨伞是蓝色。", off: false }],
  });
  assert.equal(answer(c, [c], "云杉").status, "unknown");
  assert.match(answer(c, [c], "雨伞").text, /蓝色/);
  const teen = { ...c, era: c.eras[0].id };
  assert.deepEqual(room(teen).corrections, []);
  assert.equal(room(teen).draft, "");
  assert.equal(answer(teen, [c], "雨伞").status, "unknown");
  assert.equal(
    answer(
      setRoom(c, { memories: [{ ...room(c).memories[0], off: true }] }),
      [c],
      "雨伞",
    ).status,
    "unknown",
  );
});
