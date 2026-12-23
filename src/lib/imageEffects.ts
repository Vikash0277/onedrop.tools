export interface PixelBuffer {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface PaletteColor {
  r: number;
  g: number;
  b: number;
  hex: string;
  count: number;
  share: number;
}

export function clampByte(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((channel) => clampByte(channel).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

/**
 * Convert RGBA pixels to grayscale using Rec. 601 luma weights.
 * `amount` blends between the original color (0) and full gray (1).
 */
export function grayscalePixels(input: PixelBuffer, amount = 1): Uint8ClampedArray {
  const mix = Math.max(0, Math.min(1, amount));
  const out = new Uint8ClampedArray(input.data.length);
  for (let index = 0; index < input.data.length; index += 4) {
    const r = input.data[index];
    const g = input.data[index + 1];
    const b = input.data[index + 2];
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    out[index] = clampByte(r + (gray - r) * mix);
    out[index + 1] = clampByte(g + (gray - g) * mix);
    out[index + 2] = clampByte(b + (gray - b) * mix);
    out[index + 3] = input.data[index + 3];
  }
  return out;
}

export function invertPixels(input: PixelBuffer): Uint8ClampedArray {
  const out = new Uint8ClampedArray(input.data.length);
  for (let index = 0; index < input.data.length; index += 4) {
    out[index] = 255 - input.data[index];
    out[index + 1] = 255 - input.data[index + 1];
    out[index + 2] = 255 - input.data[index + 2];
    out[index + 3] = input.data[index + 3];
  }
  return out;
}

function boxBlurOnce(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): Uint8ClampedArray {
  const r = Math.max(1, Math.round(radius));
  const window = r * 2 + 1;
  const horizontal = new Uint8ClampedArray(source.length);
  const vertical = new Uint8ClampedArray(source.length);

  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width * 4;
    for (let channel = 0; channel < 4; channel += 1) {
      let sum = 0;
      for (let offset = -r; offset <= r; offset += 1) {
        const x = Math.min(width - 1, Math.max(0, offset));
        sum += source[rowOffset + x * 4 + channel];
      }
      for (let x = 0; x < width; x += 1) {
        horizontal[rowOffset + x * 4 + channel] = Math.round(sum / window);
        const removeX = Math.min(width - 1, Math.max(0, x - r));
        const addX = Math.min(width - 1, Math.max(0, x + r + 1));
        sum +=
          source[rowOffset + addX * 4 + channel] -
          source[rowOffset + removeX * 4 + channel];
      }
    }
  }

  for (let x = 0; x < width; x += 1) {
    for (let channel = 0; channel < 4; channel += 1) {
      let sum = 0;
      for (let offset = -r; offset <= r; offset += 1) {
        const y = Math.min(height - 1, Math.max(0, offset));
        sum += horizontal[(y * width + x) * 4 + channel];
      }
      for (let y = 0; y < height; y += 1) {
        vertical[(y * width + x) * 4 + channel] = Math.round(sum / window);
        const removeY = Math.min(height - 1, Math.max(0, y - r));
        const addY = Math.min(height - 1, Math.max(0, y + r + 1));
        sum +=
          horizontal[(addY * width + x) * 4 + channel] -
          horizontal[(removeY * width + x) * 4 + channel];
      }
    }
  }

  return vertical;
}

/**
 * Smooth an image with two separable box-blur passes. The alpha channel is
 * blurred along with color so transparent borders stay soft.
 */
export function blurPixels(input: PixelBuffer, radius: number): Uint8ClampedArray {
  const safeRadius = Math.max(0, Math.min(60, Number.isFinite(radius) ? radius : 0));
  if (safeRadius < 1) return new Uint8ClampedArray(input.data);
  const passRadius = Math.max(1, Math.round(safeRadius / 2));
  const first = boxBlurOnce(input.data, input.width, input.height, passRadius);
  return boxBlurOnce(first, input.width, input.height, passRadius);
}

/** Replace blocks of pixels with their average color. */
export function pixelatePixels(input: PixelBuffer, blockSize: number): Uint8ClampedArray {
  const block = Math.max(1, Math.min(128, Math.round(Number.isFinite(blockSize) ? blockSize : 1)));
  if (block <= 1) return new Uint8ClampedArray(input.data);
  const { width, height, data } = input;
  const out = new Uint8ClampedArray(data.length);

  for (let blockY = 0; blockY < height; blockY += block) {
    const maxY = Math.min(height, blockY + block);
    for (let blockX = 0; blockX < width; blockX += block) {
      const maxX = Math.min(width, blockX + block);
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let count = 0;
      for (let y = blockY; y < maxY; y += 1) {
        for (let x = blockX; x < maxX; x += 1) {
          const index = (y * width + x) * 4;
          r += data[index];
          g += data[index + 1];
          b += data[index + 2];
          a += data[index + 3];
          count += 1;
        }
      }
      const avgR = Math.round(r / count);
      const avgG = Math.round(g / count);
      const avgB = Math.round(b / count);
      const avgA = Math.round(a / count);
      for (let y = blockY; y < maxY; y += 1) {
        for (let x = blockX; x < maxX; x += 1) {
          const index = (y * width + x) * 4;
          out[index] = avgR;
          out[index + 1] = avgG;
          out[index + 2] = avgB;
          out[index + 3] = avgA;
        }
      }
    }
  }

  return out;
}

interface ColorSample {
  r: number;
  g: number;
  b: number;
}

interface ColorBox {
  samples: ColorSample[];
  min: [number, number, number];
  max: [number, number, number];
}

function boundsFor(samples: ColorSample[]): Pick<ColorBox, "min" | "max"> {
  const min: [number, number, number] = [255, 255, 255];
  const max: [number, number, number] = [0, 0, 0];
  for (const sample of samples) {
    if (sample.r < min[0]) min[0] = sample.r;
    if (sample.g < min[1]) min[1] = sample.g;
    if (sample.b < min[2]) min[2] = sample.b;
    if (sample.r > max[0]) max[0] = sample.r;
    if (sample.g > max[1]) max[1] = sample.g;
    if (sample.b > max[2]) max[2] = sample.b;
  }
  return { min, max };
}

/**
 * Extract a small dominant palette from pixels with median-cut quantization.
 * Fully transparent pixels are ignored.
 */
export function extractPalette(input: PixelBuffer, maxColors = 6): PaletteColor[] {
  const colorCount = Math.max(1, Math.min(16, Math.round(maxColors)));
  const totalPixels = input.width * input.height;
  if (totalPixels <= 0) return [];

  const stride = Math.max(1, Math.floor(Math.sqrt(totalPixels / 24000)));
  const samples: ColorSample[] = [];

  for (let y = 0; y < input.height; y += stride) {
    for (let x = 0; x < input.width; x += stride) {
      const index = (y * input.width + x) * 4;
      if (input.data[index + 3] < 16) continue;
      samples.push({
        r: input.data[index],
        g: input.data[index + 1],
        b: input.data[index + 2],
      });
    }
  }
  if (samples.length === 0) return [];

  const boxes: ColorBox[] = [{ samples, ...boundsFor(samples) }];

  while (boxes.length < colorCount) {
    let targetIndex = -1;
    let targetChannel: 0 | 1 | 2 = 0;
    let bestRange = 0;
    let bestVolume = 0;

    boxes.forEach((box, index) => {
      if (box.samples.length < 2) return;
      const ranges: [number, number, number] = [
        box.max[0] - box.min[0],
        box.max[1] - box.min[1],
        box.max[2] - box.min[2],
      ];
      const largest = Math.max(...ranges);
      const volume = largest * box.samples.length;
      if (largest > bestRange || (largest === bestRange && volume > bestVolume)) {
        bestRange = largest;
        bestVolume = volume;
        targetIndex = index;
        targetChannel = ranges.indexOf(largest) as 0 | 1 | 2;
      }
    });

    if (targetIndex < 0 || bestRange === 0) break;
    const box = boxes[targetIndex];
    const key = (["r", "g", "b"] as const)[targetChannel];
    const sorted = [...box.samples].sort((a, b) => a[key] - b[key]);
    const middle = Math.floor(sorted.length / 2);
    const left = sorted.slice(0, middle);
    const right = sorted.slice(middle);
    if (left.length === 0 || right.length === 0) break;
    boxes.splice(
      targetIndex,
      1,
      { samples: left, ...boundsFor(left) },
      { samples: right, ...boundsFor(right) }
    );
  }

  const sampledOpaque = boxes.reduce((sum, box) => sum + box.samples.length, 0);
  return boxes
    .filter((box) => box.samples.length > 0)
    .map((box) => {
      let r = 0;
      let g = 0;
      let b = 0;
      for (const sample of box.samples) {
        r += sample.r;
        g += sample.g;
        b += sample.b;
      }
      r = Math.round(r / box.samples.length);
      g = Math.round(g / box.samples.length);
      b = Math.round(b / box.samples.length);
      return {
        r,
        g,
        b,
        hex: rgbToHex(r, g, b),
        count: box.samples.length,
        share: sampledOpaque > 0 ? box.samples.length / sampledOpaque : 0,
      };
    })
    .sort((a, b) => b.count - a.count);
}

export function paletteToJson(palette: PaletteColor[]): string {
  return JSON.stringify(
    palette.map((color) => ({
      hex: color.hex,
      rgb: { r: color.r, g: color.g, b: color.b },
      share: Number((color.share * 100).toFixed(1)),
    })),
    null,
    2
  );
}

export function hexToRgb(value: string): { r: number; g: number; b: number } | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(value.trim());
  if (!match) return null;
  const num = Number.parseInt(match[1], 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}
