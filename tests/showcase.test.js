import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  seed,
  visibleCharacters,
  period,
  changeEra,
  art,
} from "../src/model.js";
import {
  angles,
  drawing,
  rotationSet,
  dragSteps,
  wrap,
  withCostumes,
  wardrobe,
  homeLook,
} from "../src/showcase.js";

test("旋转底座每档 45°，两个方向都绕过背面和正面", () => {
  assert.equal(angles.length, 8);
  for (const width of [320, 504, 805]) {
    for (const direction of [1, -1]) {
      const cycle = Array.from(
        { length: 9 },
        (_, i) => wrap(dragSteps((direction * i * width) / 8, width)) * 45,
      );
      const expected = [0, 45, 90, 135, 180, 225, 270, 315, 0];
      assert.deepEqual(cycle, direction === 1 ? expected : expected.reverse());
    }
    assert.equal(wrap(4 + dragSteps(1, width)), 4);
    assert.equal(wrap(7 + dragSteps(width / 8, width)), 0);
  }
});

test("保留形象索引和时期，换装数据重复载入时不增加副本", () => {
  const list = seed();
  const luna = list[0];
  const next = withCostumes(list);
  assert.equal(withCostumes(next), next);
  assert.deepEqual(next[0].looks.slice(0, luna.looks.length), luna.looks);
  assert.equal(next[0].eras, luna.eras);
  assert.equal(period(next[0]).look, period(luna).look);
  assert.deepEqual(
    wardrobe(next[0]).map((i) => next[0].looks[i].title),
    ["月港旅装", "霜月礼服", "绯夜斗篷"],
  );
  const close = changeEra(next[0], { look: 1 });
  assert.equal(homeLook(close).image, art.hood);
  assert.equal(period(close).look, 1);
  assert.equal(
    rotationSet("luna", { image: "data:image/png;base64,custom" }),
    null,
  );
  assert.equal(rotationSet("custom", luna.looks[0]), null);
});

test("五位默认角色及 Luna 的两套额外皮肤都有八个独立的全身视角", () => {
  let sets = 0;
  for (const c of visibleCharacters(withCostumes(seed()))) {
    for (const index of wardrobe(c)) {
      const look = c.looks[index],
        set = rotationSet(c.id, look);
      assert.ok(set);
      sets++;
      const slots = new Set();
      for (let i = 0; i < 8; i++) {
        const f = drawing(set, i);
        if (!f) {
          assert.equal(set, "luna");
          assert.equal(i, 0);
          assert.equal(look.image, art.hood);
          slots.add(look.image);
          continue;
        }
        const bytes = readFileSync("public" + f.src);
        assert.equal(bytes.toString("ascii", 8, 16), "WEBPVP8X");
        assert.ok(bytes[20] & 16, "缺少透明通道 " + f.src);
        assert.equal(bytes.readUIntLE(24, 3) + 1, f.width);
        assert.equal(bytes.readUIntLE(27, 3) + 1, f.height);
        assert.ok(
          f.x - f.cell / 2 >= 0 &&
            f.x + f.cell / 2 <= f.width &&
            f.y >= 0 &&
            f.y + f.size <= f.height,
        );
        slots.add([f.src, f.x, f.y].join("/"));
      }
      assert.equal(slots.size, 8);
    }
  }
  assert.equal(sets, 7);
});
