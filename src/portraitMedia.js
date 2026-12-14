// Hosted looks use a URL. Local files stay as IndexedDB Blobs with a
// distinct id so concurrent edits can be compared without reading the bytes.
export function changeVideo(character, index, video) {
  return {
    ...character,
    looks: character.looks.map((look, i) => {
      if (i !== index) return look;
      const next = { ...look };
      if (video) next.video = video;
      else delete next.video;
      return next;
    }),
  };
}
export function attachPerformance(character, index, intro, idle) {
  const next = changeVideo(character, index, null);
  const look = next.looks[index];
  if (intro) look.introVideoUrl = intro;
  else delete look.introVideoUrl;
  if (idle) look.idleVideoUrl = idle;
  else delete look.idleVideoUrl;
  return next;
}
export function transparentFrame(video) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 16;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, 16, 16);
    const data = ctx.getImageData(0, 0, 16, 16).data;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 32) return true;
  } catch {
    // Cross-origin clips can play even if their pixels cannot be sampled.
  }
  return false;
}
