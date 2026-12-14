// Read a small alpha sample locally. Never draw a background, crop or reshape the art.
export async function hasTransparentBackground(src) {
  if (!src) return false;
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement("canvas");
    const size = 96;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;
    let clear = 0,
      subject = 0,
      edge = 0;
    for (let i = 0; i < size * size; i++) {
      const alpha = pixels[i * 4 + 3];
      if (alpha < 16) {
        clear++;
        const x = i % size,
          y = Math.floor(i / size);
        if (x === 0 || y === 0 || x === size - 1 || y === size - 1) edge++;
      } else if (alpha > 128) subject++;
    }
    return clear >= size * size * 0.01 && edge >= size * 0.15 && subject > 0;
  } catch {
    return false;
  }
}
