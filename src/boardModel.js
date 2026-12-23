import { profile, revision, period, uid } from "./model.js";

export const topics = {
  外貌: "appearance",
  性格: "personality",
  背景: "story",
  武器: "story",
  台词: "story",
};
export const colors = ["#b6a1ff", "#76d9da", "#ffab84", "#ef97c4", "#aec8ff"];
export const archiveName = {
  appearance: "外貌",
  personality: "性格",
  story: "故事线",
};
export function proposed(nodes) {
  return nodes
    .map((n) => ({ ...n, keep: true, text: n.text.trim() }))
    .filter((n) => n.text || n.src);
}
export function addition(item) {
  const text = item.text.trim();
  return text && ["台词", "武器"].includes(item.tag)
    ? "【" + item.tag + "】" + text
    : text;
}
export function kept(items) {
  return items.filter((n) => n.keep && (n.src || n.text.trim()));
}
// A single version for a batch. The canvas is independent of the character library.
export function fuseInto(
  c,
  items,
  grant = false,
  reviewed = null,
  decisions = {},
) {
  const chosen = kept(items).filter(
    (n) =>
      !c.ideas.some(
        (i) =>
          i.fusionId === n.id || (n.source && i.id === n.source && i.written),
      ),
  );
  if (!chosen.length) return c;
  const data = { ...profile(c) },
    pics = [...c.pics],
    records = [];
  for (const n of chosen) {
    const field = topics[n.tag],
      content = addition(n);
    if (content)
      data[field] = [data[field], content].filter(Boolean).join("\n");
    const title = n.title || n.text.trim().slice(0, 32) || n.tag + "参考图";
    const original = c.ideas.find((i) => i.id === n.source);
    const id = original?.id || uid();
    const image = n.src && pics.find((p) => p.src === n.src);
    const pictureId = n.src ? image?.id || uid() : undefined;
    if (n.src && !image)
      pics.push({
        id: pictureId,
        tag: "其他",
        title: n.text.trim().slice(0, 64) || title,
        src: n.src,
        ideaId: id,
      });
    records.push({
      ...original,
      id,
      cat: archiveName[field],
      topic: n.tag,
      title,
      content: original?.content ?? n.text.trim(),
      src: n.src,
      pictureId,
      archived: period(c).label,
      written: true,
      fusionId: n.id,
    });
  }
  const known = { ...period(c).versions[0].known };
  if (grant)
    for (const entry of chosen) {
      const key = topics[entry.tag];
      known[key] = [known[key], addition(entry)].filter(Boolean).join("\n");
    }
  if (reviewed) {
    for (const key of Object.keys(reviewed)) {
      if (reviewed[key] === profile(c)[key]) {
        known[key] = period(c).versions[0].known?.[key] ?? "";
      } else if (grant) known[key] = reviewed[key];
      else if (!reviewed[key]?.startsWith(profile(c)[key])) delete known[key];
    }
  }
  const result = revision(
    c,
    reviewed || data,
    "融合 " + chosen.length + " 条灵感",
    known,
    decisions,
  );
  return {
    ...result,
    pics: pics.length === c.pics.length ? c.pics : pics,
    ideas: [
      ...records,
      ...c.ideas.filter((i) => !records.some((record) => record.id === i.id)),
    ],
  };
}
export function zoomAt(view, x, y, factor) {
  const z = Math.max(0.32, Math.min(2, view.z * factor));
  return {
    x: x - ((x - view.x) * z) / view.z,
    y: y - ((y - view.y) * z) / view.z,
    z,
  };
}
export function worldPoint(view, x, y) {
  return { x: (x - view.x) / view.z, y: (y - view.y) / view.z };
}
