import test from "node:test";
import assert from "node:assert/strict";
import { profile, period, seed } from "../src/model.js";
import { fuseInto, proposed, worldPoint, zoomAt } from "../src/boardModel.js";
import { attachPerformance } from "../src/portraitMedia.js";

test("只构建预览时，画布和目标角色均保持原样", () => {
  const [c] = seed(),
    nodes = [
      { id: "x", tag: "台词", text: "  夜航  " },
      { id: "a", tag: "背景", text: "  " },
      { id: "p", tag: "外貌", src: "data:image/png;base64,QQ==", text: "" },
    ];
  const copy = structuredClone({ nodes, c });
  const rows = proposed(nodes);
  assert.equal(rows.length, 2);
  rows[0].text = "预览修改";
  rows.forEach((r) => (r.keep = false));
  assert.equal(fuseInto(c, rows), c);
  assert.deepEqual({ nodes, c }, copy);
});

test("融合保留原文、时期和未勾选项，图片去重，整批只产生一版", () => {
  const [c] = seed(),
    old = profile(c);
  const rows = proposed([
    { id: "x", tag: "台词", text: "星光正好。" },
    { id: "a", tag: "背景", text: "雨季到来。" },
    { id: "p", tag: "武器", text: "银纹", src: "sample.png" },
    { id: "q", tag: "外貌", text: "同一张图", src: "sample.png" },
    { id: "y", tag: "性格", text: "未采用" },
  ]);
  rows[4].keep = false;
  const next = fuseInto(c, rows);
  assert.equal(
    profile(next).story,
    old.story + "\n【台词】星光正好。\n雨季到来。\n【武器】银纹",
  );
  assert.equal(profile(next).personality, old.personality);
  assert.equal(period(next).versions.length, period(c).versions.length + 1);
  assert.equal(next.eras[0], c.eras[0]);
  assert.equal(next.pics.length, c.pics.length + 1);
  assert.equal(next.ideas[2].pictureId, next.ideas[3].pictureId);
  assert.equal(next.ideas.length, c.ideas.length + 4);
});

test("导入待归档灵感时，跨角色融合不更改来源，同角色融合更新归档状态", () => {
  const [a, b] = seed(),
    idea = a.ideas[0],
    rows = proposed([
      { source: idea.id, id: "test", tag: "背景", text: idea.content },
    ]);
  const own = fuseInto(a, rows),
    other = fuseInto(b, rows);
  assert.equal(own.ideas.length, a.ideas.length);
  assert.equal(own.ideas[0].archived, period(a).label);
  assert.notEqual(other.ideas[0].id, idea.id);
  assert(!idea.archived);
  assert.equal(own.pics, a.pics);
});

test("画布围绕指针缩放且支持平移后的坐标换算", () => {
  const view = { x: 42, y: -58, z: 1 },
    next = zoomAt(view, 842, 242, 1.5);
  assert.deepEqual(worldPoint(next, 842, 242), worldPoint(view, 842, 242));
  assert.equal(zoomAt(view, 0, 0, 9).z, 2);
  assert.equal(zoomAt(view, 0, 0, 0.01).z, 0.32);
});

test("双段视频按形象保存，移除后回到无视频状态，旧数据不变", () => {
  const [c] = seed();
  c.looks[0].video = "old.webm";
  const next = attachPerformance(c, 0, "intro.mp4", "idle.webm");
  assert.equal(next.looks[0].introVideoUrl, "intro.mp4");
  assert.equal(next.looks[0].idleVideoUrl, "idle.webm");
  assert.equal(next.looks[0].video, undefined);
  assert.equal(c.looks[0].video, "old.webm");
  assert.equal(next.looks[1], c.looks[1]);
  const cleared = attachPerformance(next, 0, null, null);
  assert.equal(cleared.looks[0].introVideoUrl, undefined);
  assert.equal(cleared.looks[0].idleVideoUrl, undefined);
});
