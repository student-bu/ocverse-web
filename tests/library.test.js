import test from "node:test";
import assert from "node:assert/strict";
import { mergeCharacter } from "../src/library.js";
import { profile, seed, revision } from "../src/model.js";

function age(c, n) {
  return revision(c, { ...profile(c), age: String(n) }, "更新年龄");
}
test("另一页收藏 Kai 不覆盖 Luna，保留新建角色", () => {
  const [luna, kai, other] = seed(),
    changed = age(luna, 26);
  const { list, copy } = mergeCharacter([other, changed, kai], kai, {
    ...kai,
    fav: true,
  });
  assert.equal(copy, undefined);
  assert.equal(list[0], other);
  assert.equal(profile(list[1]).age, "26");
  assert.equal(list[2].fav, true);
});
test("同一角色的独立字段可以并存", () => {
  const [c] = seed(),
    latest = age(c, 26);
  const result = mergeCharacter([structuredClone(latest)], c, {
    ...c,
    draft: "下次见",
  });
  assert.equal(result.list.length, 1);
  assert.equal(result.list[0].draft, "下次见");
  assert.equal(profile(result.list[0]).age, "26");
});
test("两页改写同一份经历会产生可阅读的冲突副本", () => {
  const [c] = seed();
  const { list, copy } = mergeCharacter(
    [structuredClone(age(c, 26))],
    c,
    age(c, 27),
  );
  assert.equal(list.length, 2);
  assert.notEqual(copy.id, c.id);
  assert.equal(profile(copy).age, "26");
  assert.equal(profile(list.find((x) => x.id === c.id)).age, "27");
});
