export const art = {
  port: "/art/fd4f13981b05e3ef.png",
  luna: "/art/f9b982ee4fefcb55.png",
  kai: "/art/2359eb4233ccc146.png",
  mira: "/art/f0c38d84c1e7ca29.png",
  sheet: "/art/d463cba74134a8c3.png",
  hood: "/art/4c9daf493476c9d6.png",
  close: "/art/b0a4b2521f1eed63.png",
  eye: "/art/25d4c69219fc487d.png",
  body: "/art/e3922bb4fb6ca2ac.png",
  side: "/art/d8e907e0fbc5d3ea.png",
  wear: "/art/526223a0cfe44ad1.png",
};
export const svg = Object.fromEntries(
  Object.entries({
    ambient: "8f6ad1712b55ac38.svg",
    orbit: "eceb661fdee8c7cf.svg",
    orbit2: "a23f9219e08cda40.svg",
    shade: "0d5cfc5fcbb5fcfd.svg",
    ring: "6efb7d01bc99b666.svg",
    active: "9d102d3c889799a3.svg",
    blue: "4db0413aea402490.svg",
    light: "ced19660e4161b2b.svg",
    orb: "6ca3ec29ce393e50.svg",
    pink: "d40d24188331aeed.svg",
    warm: "81ea9257eb19ed5d.svg",
    orb2: "3e4492de82288067.svg",
    edit: "5400670b7590e719.svg",
    export: "fcf944b7cc0b789e.svg",
    history: "fa971a0332630e6d.svg",
    share: "d51ee38f5fb2b4bf.svg",
    yes: "88d6a3a091dac41a.svg",
    no: "c9f146fdee37b4d1.svg",
    past: "178c028f7b1e55fc.svg",
    now: "08533aef812e542d.svg",
    on: "acf3c4a42c9a2406.svg",
    off: "e29200f32ddef1a7.svg",
  }).map(([k, v]) => [k, "/art/" + v]),
);
export const categories = {
  外貌: "appearance",
  性格: "personality",
  故事线: "story",
};
export const fields = {
  name: "角色名",
  role: "身份 / 称号",
  voice: "说话方式",
  age: "年龄",
  personality: "性格",
  appearance: "外貌",
  story: "角色经历",
  world: "所属世界观",
};
/** @returns {string} */
export const uid = () => crypto.randomUUID();
export function period(c) {
  return c.eras.find((e) => e.id === c.era);
}
export function profile(c) {
  return period(c).versions[0].data;
}
export function changeEra(c, values) {
  return {
    ...c,
    eras: c.eras.map((e) => (e.id === c.era ? { ...e, ...values } : e)),
  };
}
export function revision(c, data, title, known = undefined, decisions = {}) {
  const prior = period(c).versions[0];
  const inherited = Object.fromEntries(
    Object.entries(prior.known || {}).filter(
      ([key]) => data[key] === prior.data[key],
    ),
  );
  return changeEra(c, {
    versions: [
      {
        id: uid(),
        time: Date.now(),
        title,
        data,
        decisions,
        known: known ?? inherited,
      },
      ...period(c).versions,
    ],
  });
}
export function createEra(label, data, look = 0, desc = "") {
  return {
    id: uid(),
    label,
    look,
    desc,
    versions: [
      {
        id: uid(),
        known: {},
        title: "创建" + label + "档案",
        time: Date.now(),
        data,
      },
    ],
  };
}
export function createCharacter(data, cover, looks) {
  let e = createEra("初始设定", data);
  return {
    id: uid(),
    era: e.id,
    eras: [e],
    cover,
    looks,
    fav: false,
    pics: [],
    ideas: [],
    chat: [],
    draft: "",
  };
}
export function archive(c, idea) {
  return {
    ...c,
    ideas: [
      { ...idea, archived: period(c).label },
      ...c.ideas.filter((i) => i.id !== idea.id),
    ],
  };
}
const names = [
  "Luna",
  "Kai",
  "Mira",
  "Sylvia",
  "Lucien",
  "Aster",
  "Orion",
  "Yuki",
  "Elias",
];
const titles = [
  "月相守望者",
  "机械师",
  "星灯店主",
  "林间引路人",
  "北境骑士",
  "占星师",
  "远航领队",
  "雪原信使",
  "藏书家",
];
const stories = [
  "从月港出发，沿海岸寻找失踪的信使。途中，她结识了机械师 Kai，两人约好在下一个满月前赶回港口。",
  "擅长修理航海仪器，总把一副旧护目镜挂在脖子上。在码头遇见寻找信使的 Luna，从此和她结伴沿海岸旅行。",
  "在月港经营着一家小小的星灯店。她认识每一艘晚归的船，也替船员们保管着寄往远方的信。",
  "为误入古林的旅人点亮回家的路。",
  "守护着北境通往海岸的最后一座关隘。",
  "在塔楼里记录群星的轨迹，寻找失落的坐标。",
  "在群岛间航行，用地图记下每一处灯塔。",
  "穿越冬夜，为远方的人带去第一封春信。",
  "收藏古代航海图，试图拼回失落的海岸线。",
];
const accents = [
  "#c1adff",
  "#f1bf87",
  "#f99674",
  "#75ceac",
  "#9fc8ff",
  "#de9eff",
  "#faae82",
  "#ffabab",
  "#84baff",
];
// Keep hidden samples in storage so their edits and original tile indices survive.
const hiddenSamples = new Set(["lucien", "orion", "yuki", "elias"]);
export function isHiddenSample(id) {
  return hiddenSamples.has(id);
}
export function visibleCharacters(library) {
  return library.filter((c) => !isHiddenSample(c.id));
}

const figures = names.map((name, i) =>
  i === 0 ? art.hood : "/art/figures/" + name.toLowerCase() + ".png",
);
const galleries = new Map([
  ["luna", [art.body, "月港旅装", "神情特写", "日常服装", "兜帽侧颜"]],
  ["kai", [art.kai, "码头机械师", "发条鸟的初飞", "工坊围裙", "港湾暮色"]],
  ["mira", [art.mira, "星灯店主", "远方来信", "星灯店围裙", "雨夜守灯"]],
  [
    "sylvia",
    [
      "/art/figures/sylvia.png",
      "林间引路人",
      "初遇流萤",
      "蕨纹旅披",
      "听风入林",
    ],
  ],
  [
    "aster",
    [
      "/art/figures/aster.png",
      "塔楼占星师",
      "窥见星轨",
      "星图长外套",
      "流星掠过",
    ],
  ],
]);
function samplePictures(id) {
  const entry = galleries.get(id);
  if (!entry) return [];
  const [first, ...titles] = entry;
  const sources =
    id === "luna"
      ? [first, art.eye, art.wear, art.side]
      : [
          first,
          ...["expression", "outfit", "profile"].map(
            (kind) => `/art/gallery/${id}-${kind}.png`,
          ),
        ];
  return ["立绘", "表情", "服装", "侧颜"].map((tag, i) => ({
    id: tag,
    tag,
    title: titles[i],
    src: sources[i],
  }));
}

// Older Kai and Mira portraits have random IDs. Match the file as well.
export function withSampleArt(library) {
  let changed = false;
  const result = library.map((c) => {
    const missing = samplePictures(c.id).filter(
      (p) => !c.pics.some((old) => old.id === p.id || old.src === p.src),
    );
    if (!missing.length) return c;
    changed = true;
    return { ...c, pics: [...c.pics, ...missing] };
  });
  return changed ? result : library;
}

// Older local libraries use covers or a six-person contact sheet for the stage.
// Resolve only those specific defaults without rewriting anyone's stored looks.
export function stageLook(look) {
  const index =
    look.image === art.kai
      ? 1
      : look.image === art.mira
        ? 2
        : look.image === art.sheet && Number.isInteger(look.tile)
          ? 3 + look.tile
          : -1;
  return figures[index]
    ? { ...look, image: figures[index], fit: "full", tile: null }
    : look;
}
export function seed() {
  return names.map((name, i) => {
    const d = {
      name,
      role: titles[i],
      voice: [
        "话少，关心人时总说麻烦。",
        "谨慎，习惯先讲细节。",
        "热情，总爱追问。",
      ][i % 3],
      world: ["月港纪事", "雾林之书", "群岛来信"][Math.floor(i / 3)],
      age: ["19", "22", "20", "23", "25", "21", "27", "18", "24"][i],
      personality: [
        "冷静，嘴硬心软。",
        "沉着，细心。",
        "热情，富有好奇心。",
        "温柔，敏锐。",
        "克制，忠诚。",
        "神秘，直觉敏锐。",
        "爽朗，果断。",
        "安静，坚定。",
        "理性，严谨。",
      ][i],
      appearance: [
        "银色长发，浅紫色眼睛，常披一件绣着月纹的深蓝斗篷。",
        "黑色短发，深色工装。",
        "红色卷发，金色耳环。",
        "墨绿长发，尖耳。",
        "银色短发，黑色礼服。",
        "深紫长发，星形发饰。",
        "棕色短发，白衬衫。",
        "白色长发，红色发饰。",
        "深蓝长发，细框眼镜。",
      ][i],
      story: stories[i],
    };
    let cover = [art.luna, art.kai, art.mira][i] || art.sheet;
    /** @type {Array<{title:string, image:string, scene:string, tone:string, hue:number, fit:string, tile?:number, video?:string | {id:string, file:Blob}}>} */
    let looks = [
      {
        title: i ? "默认形象" : "月港旅装",
        image: figures[i],
        scene: art.port,
        tone: accents[i],
        hue: [0, 137, 89, -80, -32, 25, 111, 55, -24][i],
        fit: "full",
        tile: null,
      },
    ];
    if (!i)
      looks.push({
        title: "月港近景",
        image: art.close,
        scene: art.port,
        tone: "#7ce1da",
        hue: -82,
        fit: "bust",
      });
    let c = {
      ...createCharacter(d, cover, looks),
      id: name.toLowerCase(),
      tile: i >= 3 ? i - 3 : null,
    };
    c.pics = samplePictures(c.id);
    c.eras[0].versions[0].known = { ...d };
    if (i) return c;
    let teen = createEra(
      "少年期",
      {
        ...d,
        age: "15",
        story:
          "还在月港学习辨认星图，常穿一件宽大的紫色卫衣。第一次在潮汐塔独自守夜。",
        appearance: "银色长发，紫色卫衣。",
      },
      1,
    );
    teen.versions[0].known = { ...teen.versions[0].data };
    let adult = createEra("成年期", d);
    let earlier = {
      ...d,
      story:
        "从月港出发，沿海岸寻找失踪的信使。计划独自在下一个满月前赶回港口。",
    };
    adult.versions = [
      d,
      earlier,
      { ...earlier, appearance: "银色长发，浅紫色眼睛。" },
      { ...earlier, appearance: "银色长发。", personality: "冷静。" },
    ].map((data, k) => ({
      id: uid(),
      data,
      known: { ...data },
      title: [
        "更新角色经历",
        "调整斗篷与发饰",
        "补充性格设定",
        "创建成年期档案",
      ][k],
      time: Date.now() - 86400000 * k,
    }));
    const ideas = [
      [
        "港口最后一班渡船",
        "她把没寄出的信折成纸船，放进退潮的海里。",
        "故事线",
        art.port,
      ],
      [
        "月光下的耳坠",
        "银色新月下坠着一颗星，和披风上的扣子成对。",
        "外貌",
        art.side,
      ],
      [
        "留给 Kai 的灯",
        "嘴上说着「麻烦」，却已经替 Kai 留了灯。",
        "性格",
        art.eye,
      ],
    ].map(([title, content, cat, src]) => ({
      id: uid(),
      title,
      content,
      cat,
      src,
    }));
    let chat = [
      "今晚的潮汐会送来一封信。要一起去码头吗？",
      "好。我得先去给 Kai 送盏灯。",
      "他还是没修好那盏破灯？……算了，我替他留了一盏。",
      "我到码头了。你在哪儿？",
      "你来得正好。刚才退潮的时候，我在栈桥下捡到一封信。\n信封上……写着你的名字。",
    ].map((text, k) => ({ me: !!(k % 2), text }));
    return {
      ...c,
      eras: [teen, adult],
      era: adult.id,
      fav: true,
      ideas,
      chat,
      rooms: {
        [adult.id]: {
          messages: chat,
          memories: [],
          corrections: [],
          draft: "",
          sessions: [],
        },
      },
    };
  });
}
export function snapshot(c, all, selected) {
  const d = profile(c),
    fields = {};
  if (selected[0])
    Object.assign(fields, {
      name: d.name,
      role: d.role,
      age: d.age,
      world: d.world,
      era: period(c).label,
      cover: c.cover,
      tile: c.tile,
    });
  if (selected[1])
    Object.assign(fields, {
      appearance: d.appearance,
      personality: d.personality,
    });
  if (selected[2])
    fields.pics = c.pics.map(({ src, title, tag }) => ({ src, title, tag }));
  if (selected[3]) fields.story = d.story;
  if (selected[4])
    fields.related = all
      .filter((r) => r.id !== c.id && profile(r).world === d.world)
      .map((r) => profile(r).name);
  return fields;
}
export function reply(d, msg, k) {
  if (/你好|是谁|名字/.test(msg))
    return (
      "我是" + d.name + "，" + d.role + "。今天想听我讲讲" + d.world + "吗？"
    );
  if (/经历|故事|过去/.test(msg))
    return d.story || "这段故事还没写完。你想从哪里开始？";
  if (/信|月亮|潮汐/.test(msg) && d.world === "月港纪事")
    return [
      "信纸上画着一轮新月。你觉得它在指向什么地方？",
      "潮水还没退，我们去灯塔下等一会儿吧。",
    ][k % 2];
  return [
    "你说的「" +
      msg.slice(0, 22) +
      "」，让我想起了" +
      d.world +
      "。再多说一点吧。",
    "如果是你，接下来会做什么？",
    "我会记得这一刻。我们一起把这个故事写下去吧。",
  ][k % 3];
}
