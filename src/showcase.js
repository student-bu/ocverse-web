import { art, period, stageLook } from "./model.js";
import { frameSet } from "./frameSets.js";

export const angles = [
  "正面",
  "左前",
  "左侧",
  "左后",
  "背面",
  "右后",
  "右侧",
  "右前",
];
export const wrap = (i) =>
  ((i % angles.length) + angles.length) % angles.length;
export const dragSteps = (dx, width) =>
  Math.sign(dx) * Math.floor(Math.abs(dx) / (width / 8) + 0.5);

const outfits = [
  {
    title: "霜月礼服",
    file: "frost",
    tone: "#b3e2ff",
    hue: -32,
    description: "银色长发，浅紫色眼睛，戴着月冠，白色礼服的肩头缀有银线刺绣。",
  },
  {
    title: "绯夜斗篷",
    file: "crimson",
    tone: "#ffacb1",
    hue: 78,
    description: "银色长发，浅紫色眼睛，酒红色兜帽下垂着一串金色月饰。",
  },
];
const path = (file) => "/art/stage/" + file + ".webp";
export const skinFor = (look) =>
  outfits.find((s) => path(s.file) === look.image);

// Append only. Existing eras, videos and user uploads reference their original indexes.
export function withCostumes(list) {
  const luna = list.find((c) => c.id === "luna");
  const original = luna?.looks.find((l) => l.image === art.hood);
  if (!original) return list;
  const extra = outfits
    .filter((s) => !luna.looks.some((l) => l.image === path(s.file)))
    .map(({ title, file, tone, hue }) => ({
      title,
      image: path(file),
      tone,
      hue,
      fit: "full",
      scene: original.scene,
      tile: null,
    }));
  if (!extra.length) return list;
  return list.map((c) =>
    c === luna ? { ...c, looks: [...c.looks, ...extra] } : c,
  );
}

export function wardrobe(c) {
  const current = period(c).look;
  return c.looks
    .map((_, i) => i)
    .filter((i) => i === current || c.looks[i].image !== art.close);
}
export function homeLook(c) {
  const active = stageLook(c.looks[period(c).look] || c.looks[0]);
  return active.fit === "full"
    ? active
    : c.looks.map(stageLook).find((l) => l.fit === "full" && l.image) || active;
}

export function rotationSet(id, look) {
  const skin = skinFor(look);
  return skin ? skin.file + "Turn" : frameSet(id, look) ? id : null;
}

// Transparent head/foot margins measured at 600 display pixels, clockwise
// from 0°. Align the visible figure to the same height and sole line.
// prettier-ignore
const margins = {
  luna:[[0,0],[6,6],[6,9],[5,8],[5,7],[4,7],[3,7],[3,4]],
  kai:[[2,3],[7,6],[7,8],[7,11],[4,8],[4,6],[6,7],[5,1]],
  mira:[[3,2],[9,7],[9,7],[9,8],[10,9],[9,8],[10,8],[8,5]],
  sylvia:[[4,3],[12,13],[12,13],[12,10],[10,5],[10,5],[10,7],[10,3]],
  aster:[[3,2],[7,11],[6,17],[6,13],[6,4],[5,5],[6,5],[5,6]],
  frostTurn:[[4,7],[8,10],[8,11],[8,11],[7,4],[7,5],[10,6],[7,1]],
  crimsonTurn:[[5,7],[6,6],[8,8],[7,6],[5,4],[5,5],[6,6],[5,6]],
};

export function drawing(set, i) {
  const [head, foot] = margins[set][i];
  const scale = 590 / (600 - head - foot);
  return {
    src: "/art/rotation-hd/" + set + "/" + i * 45 + ".webp",
    height: 600 * scale,
    top: 88 - head * scale,
    reverse: set === "kai" && i === 1,
  };
}
