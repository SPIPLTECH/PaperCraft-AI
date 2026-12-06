export interface Logo { data: Buffer; width: number; height: number }

/**
 * Normalises an uploaded school logo for print: decodes any supported image, trims plain white/transparent margins
 * (so the emblem fills its box instead of floating small), downsizes very large images and re-encodes as PNG.
 * Returns the real pixel size so exports can keep the aspect ratio. Null if the image cannot be read.
 */
export async function prepareLogo(buf: Buffer | null): Promise<Logo | null> {
  if (!buf?.length) return null;
  try {
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const img = await loadImage(buf); const W = img.width, H = img.height; if (!W || !H) return null;
    const src = createCanvas(W, H); const sx = src.getContext("2d"); sx.drawImage(img, 0, 0);
    const px = sx.getImageData(0, 0, W, H).data;
    const blank = (i: number) => px[i + 3] < 16 || (px[i] > 245 && px[i + 1] > 245 && px[i + 2] > 245);
    let top = 0, bottom = H - 1, left = 0, right = W - 1;
    const rowBlank = (y: number) => { for (let x = 0; x < W; x++) if (!blank((y * W + x) * 4)) return false; return true; };
    const colBlank = (x: number) => { for (let y = top; y <= bottom; y++) if (!blank((y * W + x) * 4)) return false; return true; };
    while (top < bottom && rowBlank(top)) top++;
    while (bottom > top && rowBlank(bottom)) bottom--;
    while (left < right && colBlank(left)) left++;
    while (right > left && colBlank(right)) right--;
    let w = right - left + 1, h = bottom - top + 1;
    if (w < 8 || h < 8) { top = 0; left = 0; w = W; h = H; } // nothing meaningful found: keep the original
    const pad = Math.round(Math.max(w, h) * 0.03), scale = Math.min(1, 600 / Math.max(w, h));
    const ow = Math.max(1, Math.round((w + 2 * pad) * scale)), oh = Math.max(1, Math.round((h + 2 * pad) * scale));
    const out = createCanvas(ow, oh); const ox = out.getContext("2d");
    ox.imageSmoothingEnabled = true; ox.imageSmoothingQuality = "high";
    ox.drawImage(img, left, top, w, h, pad * scale, pad * scale, w * scale, h * scale);
    return { data: out.toBuffer("image/png"), width: ow, height: oh };
  } catch { return null; }
}

/** Largest size that fits a box while keeping the logo's proportions. */
export const fitBox = (l: Logo, maxW: number, maxH: number) => { const s = Math.min(maxW / l.width, maxH / l.height); return { width: Math.round(l.width * s), height: Math.round(l.height * s) }; };
