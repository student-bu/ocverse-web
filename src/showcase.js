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

// Each sheet is registered to the same sole line, even if the drawings
// have different transparent margins. Columns are measured in source pixels.
const sheets = {
  frostTurn: {
    width: 1536,
    height: 1024,
    cell: 335,
    rows: [3, 511],
    size: 500,
    centers: [218, 580, 958, 1317, 209, 589, 949, 1327],
  },
  crimsonTurn: {
    width: 1536,
    height: 1024,
    cell: 335,
    rows: [3, 515],
    size: 502,
    centers: [220, 586, 952, 1329, 220, 583, 952, 1323],
  },
  kai: {
    width: 1262,
    height: 1246,
    cell: 258,
    rows: [0, 623],
    size: 587,
    centers: [194, 485, 788, 1080, 185, 477, 789, 1078],
  },
  mira: {
    width: 1448,
    height: 1086,
    cell: 312,
    rows: [1, 544],
    size: 530,
    centers: [216, 549, 897, 1248, 207, 549, 906, 1261],
  },
  sylvia: {
    width: 1448,
    height: 1086,
    cell: 362,
    rows: [2, 545],
    size: 520,
    centers: [181, 543, 905, 1267, 181, 543, 905, 1267],
  },
  aster: {
    width: 1536,
    height: 1024,
    cell: 384,
    rows: [0, 511],
    size: 502,
    centers: [192, 576, 960, 1344, 192, 576, 960, 1344],
  },
};
export function rotationSet(id, look) {
  const skin = skinFor(look);
  return skin ? skin.file + "Turn" : frameSet(id, look) ? id : null;
}
export function drawing(set, i) {
  if (set === "luna") {
    if (i === 0) return null;
    const front = i < 5;
    return {
      src: path(front ? "lunaA" : "lunaB"),
      width: front ? 1900 : 1681,
      height: front ? 828 : 936,
      size: front ? 828 : 936,
      cell: front ? 444 : 510,
      x: [0, 279, 720, 1198, 1646, 330, 866, 1412][i],
      y: 0,
      h: front ? 598 : 592,
      top: front ? 84 : 87,
    };
  }
  const sheet = sheets[set];
  if (!sheet) return null;
  const { centers, rows, ...box } = sheet;
  return {
    ...box,
    src: path(set),
    x: centers[i],
    y: rows[i >> 2],
    h: 600,
    top: 81,
    reverse: set === "kai" && i === 1,
  };
}
