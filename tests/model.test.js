import test from "node:test";
import assert from "node:assert/strict";
import {
  seed,
  profile,
  period,
  revision,
  changeEra,
  archive,
  snapshot,
  svg,
  art,
} from "../src/model.js";
import { statSync } from "node:fs";
test("所有本地素材可用，主角色和图集数据完整", () => {
  const list = seed();
  assert.equal(list.length, 9);
  assert.equal(new Set(list.map((x) => x.id)).size, 9);
  for (const path of [...Object.values(art), ...Object.values(svg)])
    assert(statSync("public" + path).size > 0, path);
  for (const item of list) assert(item.looks[period(item).look]);
  assert.equal(list[0].pics.length, 4);
});
test("跨时期切换不覆盖原来的立绘和版本", () => {
  let [l] = seed(),
    before = profile(l);
  let n = revision(
    changeEra(l, { look: 1 }),
    { ...before, age: "27" },
    "新的年龄",
  );
  let teen = { ...n, era: n.eras[0].id };
  assert.equal(profile(teen).age, "15");
  assert.equal(profile(n).age, "27");
  assert.equal(period(l).look, 0);
  assert.equal(period(n).look, 1);
  assert.equal(period(n).versions[1].data.age, "19");
  let restored = revision(n, before, "恢复");
  assert.deepEqual(profile(restored), before);
  assert.equal(period(restored).versions[1].data.age, "27");
});
test("归档只更新素材库，保持生效设定、版本、分享和其他草稿不变", () => {
  let [c] = seed(),
    i = c.ideas[0];
  let updated = archive(c, i);
  assert.equal(profile(updated), profile(c));
  assert.equal(period(updated).versions, period(c).versions);
  assert.equal(archive(updated, i).ideas.length, c.ideas.length);
  assert(
    !snapshot(updated, [updated], [1, 1, 0, 1, 1]).story.includes(i.content),
  );
  assert.equal(profile(updated).appearance, profile(c).appearance);
  assert.equal(updated.ideas.filter((z) => !z.archived).length, 2);
  assert.equal(updated.ideas[0].archived, period(c).label);
  assert.equal(c.ideas.filter((z) => !z.archived).length, 3);
});
test("分享快照只包含勾选的字段，不含对话和历史", () => {
  const all = seed(),
    c = all[0];
  const limited = snapshot(c, all, [false, false, false, true, false]);
  assert.deepEqual(limited, { story: profile(c).story });
  const visible = snapshot(c, all, [true, true, true, true, true]);
  for (const key of ["ideas", "chat", "draft", "eras", "versions", "looks"])
    assert(!(key in visible));
  assert.deepEqual(visible.related, ["Kai", "Mira"]);
  assert.equal(visible.pics.length, 4);
});
