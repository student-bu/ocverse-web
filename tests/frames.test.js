import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { seed, visibleCharacters } from "../src/model.js";
import {
  angles,
  lastView,
  turnCycle,
  dragView,
  poses,
  holds,
  frameSet,
  cardFrames,
} from "../src/frameSets.js";

function sprite(file) {
  const data = readFileSync("public" + file);
  assert.equal(data.toString("ascii", 8, 16), "WEBPVP8X", file);
  assert.ok(data[20] & 16, "透明通道 " + file);
  return [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
}

test("五套默认形象各有 12 个视角和 5 张透明、同尺寸的动作帧", () => {
  const actors = visibleCharacters(seed());
  assert.equal(actors.length, 5);
  for (const who of actors) {
    const base = cardFrames(who, who.looks[0]);
    assert.ok(base);
    assert.deepEqual(sprite(base + "turn.webp"), [1448, 1086]);
    const sizes = [1, 2, 3, 4, 5].map((i) =>
      sprite(base + "pose-" + i + ".webp"),
    );
    for (const size of sizes) assert.deepEqual(size, sizes[0]);
  }
  assert.equal(angles.length, 12);
  assert.equal(angles[6], 90);
  assert.equal(angles[lastView], 180);
  assert.equal(poses.length, holds.length);
  assert.deepEqual(poses, [1, 2, 3, 4, 5, 4, 3, 2, 1]);
});

test("转身回正后继续下一轮，往返均逐帧切换", () => {
  assert.equal(turnCycle.length, 2 * lastView);
  assert.equal(turnCycle[0], 0);
  assert.equal(turnCycle[lastView], lastView);
  for (const [i, j] of turnCycle.entries())
    assert.equal(Math.abs(j - turnCycle[(i + 1) % turnCycle.length]), 1);
  assert.ok(holds[0] + holds.at(-1) < 1000);
});

test("转身不会替换自定义封面、其他形象或用户新建的角色", () => {
  const luna = seed()[0],
    look = luna.looks[0];
  assert.equal(
    cardFrames({ ...luna, cover: "data:image/png;base64,abc" }, look),
    null,
  );
  assert.equal(frameSet("luna", luna.looks[1]), null);
  assert.equal(frameSet("custom", look), null);
  assert.equal(frameSet("luna", { ...look, image: null }), null);
});

test("拖动能从正面到背面、反向回正，越界停在起止帧", () => {
  for (const w of [240, 396, 524]) {
    assert.equal(dragView(0, w * 0.47, w), lastView);
    assert.equal(dragView(0, -w * 0.47, w), lastView);
    assert.equal(dragView(lastView, w, w), 0);
    assert.equal(dragView(3, -w, w), lastView);
    assert.equal(dragView(6, 0, w), 6);
  }
});
