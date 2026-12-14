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
export function fuseInto(c, items) {
  const chosen = kept(items);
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
    const original = c.ideas.find((i) => i.id === n.source && !i.archived);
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
      content: n.text.trim(),
      src: n.src,
      pictureId,
      archived: period(c).label,
    });
  }
  const result = revision(c, data, "融合 " + chosen.length + " 条灵感");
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
