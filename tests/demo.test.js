import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  profile,
  archive,
  period,
  revision,
  snapshot,
} from "../src/model.js";
import {
  answer,
  visible,
  room,
  setRoom,
  checks,
  current,
  search,
  splitText,
  sectionsFor,
  missing,
  copyIdea,
  suggest,
} from "../src/lore.js";
import { fuseInto } from "../src/boardModel.js";
import { publicAddress } from "../tools/imports.js";
test("同一素材只写一次，写入档案不等于角色知情", () => {
  const [c] = seed();
  const i = { ...c.ideas[0], content: "信使把红宝石藏在暗格。" };
  const saved = archive(c, i);
  const list = [
    { id: "slot", source: i.id, keep: true, text: i.content, tag: "背景" },
  ];
  const next = fuseInto(saved, list);
  assert.equal(saved.ideas.length, next.ideas.length);
  assert.equal(period(next).versions.length, period(c).versions.length + 1);
  assert.equal(fuseInto(next, list), next);
  assert(!answer(next, [next], "红宝石").text.includes("暗格"));
  assert(snapshot(next, [next], [1, 1, 0, 1, 1]).story.includes("暗格"));
  assert(
    answer(fuseInto(saved, list, true), [], "红宝石").text.includes("暗格"),
  );
});
test("复制素材后角色可独立编辑", () => {
  const [a, b] = seed(),
    i = a.ideas[0],
    copy = copyIdea(i);
  copy.content = "新的故事";
  assert.notEqual(copy.id, i.id);
  assert.notEqual(archive(b, copy).ideas[0].content, i.content);
  assert.equal(a.ideas[0], i);
});
test("四项开聊条件，对照空字段", () => {
  const d = profile(seed()[0]);
  assert.deepEqual(missing(d), []);
  for (const k of ["role", "personality", "story", "voice"])
    assert.equal(missing({ ...d, [k]: "   " }).length, 1);
});
test("待确认、公开、时期与其他世界分别过滤", () => {
  const [a, b, , outside] = seed();
  const info = {
    approved: false,
    text: "Luna 成年期藏了一颗红宝石",
    grants: suggest("Luna 成年期", [a, b], a),
  };
  assert(!visible(info, a));
  const younger = { ...a, era: a.eras[0].id };
  info.approved = true;
  assert(visible(info, a));
  assert(!visible(info, younger));
  assert(!visible(info, b));
  const library = [
    {
      sources: [
        {
          published: true,
          world: profile(a).world,
          id: "a",
          title: "海港",
          parts: [info, { approved: true, public: true, text: "船" }],
        },
      ],
    },
  ];
  assert.equal(sectionsFor(library, a).length, 2);
  assert.equal(sectionsFor(library, b).length, 1);
  assert.equal(sectionsFor(library, outside).length, 0);
});
test("五万字长资料中检索首、中、尾，排除未批准片段并限制总量", () => {
  const [a] = seed();
  const filler = "港湾传来远处的钟声。".repeat(2500);
  const data =
    "门牌号是蓝色。\n\n" +
    filler +
    "\n\n密码簿在顶楼。\n\n" +
    filler +
    "\n\n航海图在西塔。";
  assert(data.length > 50000);
  const parts = splitText(data).map((part) => ({
    ...part,
    approved: true,
    public: true,
  }));
  parts.unshift({ text: "航海图在禁区", approved: false, public: true });
  const list = sectionsFor(
    [{ sources: [{ published: true, world: profile(a).world, parts }] }],
    a,
  );
  for (const [q, expected] of [
    ["门牌号", "蓝色"],
    ["密码簿", "顶楼"],
    ["航海图", "西塔"],
  ]) {
    const hits = search(list, q);
    assert(hits[0].snippet.includes(expected));
    assert(!hits.some((h) => h.text.includes("禁区")));
  }
  const many = search(list, "钟声");
  assert(
    many.length <= 4 && many.reduce((n, h) => n + h.text.length, 0) <= 960,
  );
  assert.equal(search(list, "不存在的玫瑰").length, 0);
});
test("冲突与疑点分别处理，染发经历可以和原发色并存", () => {
  const d = profile(seed()[0]);
  assert.equal(
    checks(d, { ...d, story: "去码头时把头发染成了黑发。" }).length,
    0,
  );
  const rows = checks(d, { ...d, story: "她生来就是黑发。传闻她有蓝色眼睛。" });
  assert.equal(rows.length, 2);
  assert(rows.some((v) => v.reason.includes("证据不足")));
});
test("记忆与新版本冲突必须先询问，撤销和换期不再读取", () => {
  const [a] = seed(),
    memory = { id: "m", version: current(a).id, text: "两盏灯代表平安。" };
  const adult = setRoom(a, { memories: [memory] });
  assert.equal(answer(adult, [], "两盏灯").text, memory.text);
  const next = revision(
    adult,
    { ...profile(a), story: "只留一盏灯。" },
    "改灯",
  );
  assert.equal(answer(next, [], "两盏灯").conflict.id, "m");
  assert.deepEqual(room({ ...next, era: a.eras[0].id }).memories, []);
  assert(
    !answer(
      setRoom(next, { memories: [{ ...memory, off: true }] }),
      [],
      "两盏灯",
    ).text.includes("平安"),
  );
});
test("链接提取不接受本机、私网或直连保留地址", () => {
  for (const ip of [
    "127.0.0.1",
    "::1",
    "192.168.0.5",
    "169.254.169.254",
    "::ffff:10.0.0.1",
    "198.18.0.1",
  ])
    assert(!publicAddress(ip));
  assert(publicAddress("8.8.8.8"));
});
import { applyPreview } from "../src/library.js";
test("过期的确认不能覆盖最新版本或切换后的时期", () => {
  const [c] = seed();
  const change = revision(c, { ...profile(c), age: "20" }, "已生效");
  const stale = revision(c, { ...profile(c), age: "21" }, "另一窗口");
  assert(applyPreview([change], c, stale).stale);
  assert(applyPreview([{ ...c, era: c.eras[0].id }], c, stale).stale);
  assert.equal(profile(applyPreview([c], c, stale).list[0]).age, "21");
});
