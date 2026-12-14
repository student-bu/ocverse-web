import test from "node:test";
import assert from "node:assert/strict";
import { seed, stageLook, snapshot, art } from "../src/model.js";
import { changeVideo } from "../src/portraitMedia.js";
import { mergeCharacter, same } from "../src/library.js";
test("形象微视频独立于封面、其他服装、时期和分享快照", () => {
  const all = seed(),
    luna = all[0];
  const updated = changeVideo(luna, 1, "/demo.webm");
  assert.equal(updated.looks[1].video, "/demo.webm");
  assert.equal(updated.looks[0], luna.looks[0]);
  assert.equal(updated.eras, luna.eras);
  assert.equal(updated.cover, luna.cover);
  assert.deepEqual(
    snapshot(updated, all, Array(5).fill(true)),
    snapshot(luna, all, Array(5).fill(true)),
  );
  assert.deepEqual(changeVideo(updated, 1, null), luna);
  assert.equal(
    stageLook({ image: art.kai, video: "/demo.mp4" }).video,
    "/demo.mp4",
  );
});
test("本地视频支持结构化克隆，不覆盖另一标签页的收藏", () => {
  const [, c] = seed();
  const video = {
    id: crypto.randomUUID(),
    file: new Blob(["clip"], { type: "video/webm" }),
  };
  const updated = changeVideo(c, 0, video);
  assert(same(updated, structuredClone(updated)));
  assert(
    !same(updated, changeVideo(c, 0, { ...video, id: crypto.randomUUID() })),
  );
  const result = mergeCharacter([{ ...c, fav: true }], c, updated);
  assert(result.list[0].fav);
  assert.equal(result.list[0].looks[0].video, video);
  assert.equal(result.copy, undefined);
});
