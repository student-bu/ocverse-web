import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import {
  seed,
  visibleCharacters,
  snapshot,
  withSampleArt,
} from "../src/model.js";
import { mergeCharacter } from "../src/library.js";

test("只隐藏四位示例角色，保留用户同名角色和原档案", () => {
  const library = seed();
  const visible = visibleCharacters(library);
  assert.deepEqual(
    visible.map((c) => c.id),
    ["luna", "kai", "mira", "sylvia", "aster"],
  );
  const lucien = library.find((c) => c.id === "lucien");
  const custom = { ...lucien, id: crypto.randomUUID() };
  assert.equal(visibleCharacters([...library, custom]).at(-1), custom);
  const aster = visible.at(-1);
  assert.deepEqual(
    snapshot(aster, visible, [false, false, false, false, true]).related,
    ["Sylvia"],
  );
  const saved = mergeCharacter(library, aster, { ...aster, fav: true }).list;
  assert.equal(saved.length, 9);
  assert.equal(
    saved.find((c) => c.id === "lucien"),
    lucien,
  );
});

test("五位示例角色各有四类设定图，20 张图片都不同", () => {
  const hashes = new Set();
  for (const c of visibleCharacters(seed())) {
    assert.deepEqual(
      c.pics.map((p) => p.tag),
      ["立绘", "表情", "服装", "侧颜"],
    );
    assert.equal(new Set(c.pics.map((p) => p.id)).size, 4);
    for (const p of c.pics) {
      assert.ok(p.title);
      const bytes = readFileSync("public" + p.src);
      hashes.add(createHash("sha256").update(bytes).digest("hex"));
    }
  }
  assert.equal(hashes.size, 20);
});

test("旧图库补图不重复，不更改用户上传、原图标题或隐藏角色", () => {
  const [, kai, mira, sylvia, lucien, aster] = seed();
  const original = {
    ...kai.pics[0],
    id: crypto.randomUUID(),
    title: "我改过的标题",
  };
  const upload = {
    id: crypto.randomUUID(),
    tag: "表情",
    title: "我画的",
    src: "data:image/png;base64,abcd",
  };
  const custom = { ...sylvia, id: crypto.randomUUID(), pics: [upload] };
  const old = [
    { ...kai, pics: [original, upload] },
    { ...mira, pics: mira.pics.slice(0, 1) },
    { ...sylvia, pics: [] },
    lucien,
    { ...aster, pics: [] },
    custom,
  ];
  const updated = withSampleArt(old);
  assert.deepEqual(
    updated.map((c) => c.pics.length),
    [5, 4, 4, 0, 4, 1],
  );
  assert.deepEqual(updated[0].pics.slice(0, 2), [original, upload]);
  assert.equal(updated[3], lucien);
  assert.equal(updated[5], custom);
  assert.equal(withSampleArt(updated), updated);
  assert.equal(old[0].pics.length, 2);
});
