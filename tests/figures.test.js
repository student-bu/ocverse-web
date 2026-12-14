import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { art, seed, stageLook } from "../src/model.js";
test("九位示例角色使用独立透明立绘，封面继续使用原图", () => {
  const actors = seed();
  assert.equal(new Set(actors.map((c) => c.looks[0].image)).size, 9);
  for (const c of actors)
    for (const l of c.looks) {
      assert.notEqual(l.image, c.cover);
      assert.ok(l.tile == null, "人物不使用拼图切片");
      assert.equal(
        readFileSync("public" + l.image)[25],
        6,
        "PNG 必须有独立透明通道 " + l.image,
      );
    }
});
test("旧默认肖像升级只改变显示，保留已有封面、换装及用户数据", () => {
  for (const c of seed().slice(1)) {
    const old = { ...c.looks[0], image: c.cover, fit: "photo", tile: c.tile };
    const view = stageLook(old);
    assert.deepEqual(view, c.looks[0]);
    assert.equal(old.image, c.cover);
  }
  const own = {
    image: "data:image/png;base64,abc",
    fit: "bust",
    scene: art.port,
  };
  assert.equal(stageLook(own), own);
});
test("详情和对话的人物层无蒙版、轮廓框或裁切路径", () => {
  for (const file of [
    "src/style.css",
    "src/desktop.css",
    "src/studio.css",
    "src/portrait.css",
    "src/reveal.css",
  ]) {
    const css = readFileSync(file, "utf8");
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (
        /\.actor\b|\.sample img|\.portraitPlane|\.stillArtwork|\.breath\b/.test(
          selector,
        )
      )
        assert.doesNotMatch(
          body,
          /(?:mask(?:-image)?|clip-path|border(?:-radius)?|box-shadow)\s*:/,
          selector,
        );
    }
  }
});
