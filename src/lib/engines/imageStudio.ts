import type { SourceImageFormat } from "../imageCodecClient";
import type { StudioFormat } from "./imageCodec";

export type ConversionSource =
  | Exclude<SourceImageFormat, "raster">
  | "jpg"
  | "png"
  | "webp"
  | "svg";

export interface ConversionSpec {
  from: ConversionSource;
  to: StudioFormat;
}

function buildConversionMatrix(): Record<string, ConversionSpec> {
  const entries: Array<[string, ConversionSource, StudioFormat]> = [];
  const add = (from: ConversionSource, targets: StudioFormat[]) => {
    for (const to of targets) entries.push([`${from}-to-${to}`, from, to]);
  };
  add("avif", ["bmp", "gif", "ico", "png", "tiff", "webp"]);
  add("bmp", ["avif", "gif", "ico", "jpg", "png", "tiff", "webp"]);
  add("gif", ["avif", "bmp", "ico", "jpg", "png", "tiff", "webp"]);
  add("heic", ["avif", "bmp", "gif", "ico", "tiff", "webp"]);
  add("jpg", ["bmp", "gif", "ico", "tiff"]);
  add("png", ["avif", "bmp", "gif", "ico", "tiff"]);
  add("tiff", ["avif", "bmp", "gif", "ico", "jpg", "png", "webp"]);
  add("webp", ["avif", "bmp", "gif", "ico", "tiff"]);
  add("svg", ["avif", "bmp", "gif", "ico", "jpg", "tiff", "webp"]);
  return Object.fromEntries(entries.map(([slug, from, to]) => [slug, { from, to }]));
}

export const CONVERSION_MATRIX = buildConversionMatrix();

export interface PlatformPreset {
  slug: string;
  label: string;
  width: number;
  height: number;
  fileNameSuffix: string;
}

export const PLATFORM_PRESETS: Record<string, PlatformPreset> = {
  "amazon-product-image-resizer": {
    slug: "amazon-product-image-resizer",
    label: "Amazon Product",
    width: 2000,
    height: 2000,
    fileNameSuffix: "amazon-2000x2000",
  },
  "etsy-listing-image-resizer": {
    slug: "etsy-listing-image-resizer",
    label: "Etsy Listing",
    width: 2000,
    height: 1500,
    fileNameSuffix: "etsy-2000x1500",
  },
  "flipkart-product-image-resizer": {
    slug: "flipkart-product-image-resizer",
    label: "Flipkart Product",
    width: 1500,
    height: 1500,
    fileNameSuffix: "flipkart-1500x1500",
  },
  "google-business-photo-resizer": {
    slug: "google-business-photo-resizer",
    label: "Google Business Cover",
    width: 1024,
    height: 576,
    fileNameSuffix: "google-business-1024x576",
  },
  "discord-avatar-resizer": {
    slug: "discord-avatar-resizer",
    label: "Discord Avatar",
    width: 512,
    height: 512,
    fileNameSuffix: "discord-avatar-512x512",
  },
  "facebook-cover-photo-resizer": {
    slug: "facebook-cover-photo-resizer",
    label: "Facebook Cover",
    width: 1640,
    height: 856,
    fileNameSuffix: "facebook-cover-1640x856",
  },
  "facebook-post-size-resizer": {
    slug: "facebook-post-size-resizer",
    label: "Facebook Post",
    width: 1200,
    height: 630,
    fileNameSuffix: "facebook-post-1200x630",
  },
  "instagram-post-size-resizer": {
    slug: "instagram-post-size-resizer",
    label: "Instagram Post",
    width: 1080,
    height: 1080,
    fileNameSuffix: "instagram-post-1080x1080",
  },
  "instagram-reel-cover-resizer": {
    slug: "instagram-reel-cover-resizer",
    label: "Instagram Reel Cover",
    width: 1080,
    height: 1920,
    fileNameSuffix: "instagram-reel-1080x1920",
  },
  "instagram-story-size-resizer": {
    slug: "instagram-story-size-resizer",
    label: "Instagram Story",
    width: 1080,
    height: 1920,
    fileNameSuffix: "instagram-story-1080x1920",
  },
  "linkedin-banner-resizer": {
    slug: "linkedin-banner-resizer",
    label: "LinkedIn Banner",
    width: 1584,
    height: 396,
    fileNameSuffix: "linkedin-banner-1584x396",
  },
  "linkedin-post-size-resizer": {
    slug: "linkedin-post-size-resizer",
    label: "LinkedIn Post",
    width: 1200,
    height: 627,
    fileNameSuffix: "linkedin-post-1200x627",
  },
  "pinterest-pin-size-resizer": {
    slug: "pinterest-pin-size-resizer",
    label: "Pinterest Pin",
    width: 1000,
    height: 1500,
    fileNameSuffix: "pinterest-pin-1000x1500",
  },
  "shopify-product-image-resizer": {
    slug: "shopify-product-image-resizer",
    label: "Shopify Product",
    width: 2048,
    height: 2048,
    fileNameSuffix: "shopify-2048x2048",
  },
  "snapchat-geofilter-resizer": {
    slug: "snapchat-geofilter-resizer",
    label: "Snapchat Geofilter",
    width: 1080,
    height: 1920,
    fileNameSuffix: "snapchat-geofilter-1080x1920",
  },
  "telegram-sticker-resizer": {
    slug: "telegram-sticker-resizer",
    label: "Telegram Sticker",
    width: 512,
    height: 512,
    fileNameSuffix: "telegram-sticker-512x512",
  },
  "tiktok-cover-resizer": {
    slug: "tiktok-cover-resizer",
    label: "TikTok Cover",
    width: 1080,
    height: 1920,
    fileNameSuffix: "tiktok-cover-1080x1920",
  },
  "twitch-banner-resizer": {
    slug: "twitch-banner-resizer",
    label: "Twitch Banner",
    width: 1200,
    height: 480,
    fileNameSuffix: "twitch-banner-1200x480",
  },
  "twitter-header-resizer": {
    slug: "twitter-header-resizer",
    label: "Twitter Header",
    width: 1500,
    height: 500,
    fileNameSuffix: "twitter-header-1500x500",
  },
  "twitter-post-size-resizer": {
    slug: "twitter-post-size-resizer",
    label: "Twitter Post",
    width: 1600,
    height: 900,
    fileNameSuffix: "twitter-post-1600x900",
  },
  "visa-photo-resizer": {
    slug: "visa-photo-resizer",
    label: "Visa Photo",
    width: 600,
    height: 600,
    fileNameSuffix: "visa-photo-600x600",
  },
  "wallpaper-resizer": {
    slug: "wallpaper-resizer",
    label: "HD Wallpaper",
    width: 1920,
    height: 1080,
    fileNameSuffix: "wallpaper-1920x1080",
  },
  "whatsapp-dp-resizer": {
    slug: "whatsapp-dp-resizer",
    label: "WhatsApp DP",
    width: 500,
    height: 500,
    fileNameSuffix: "whatsapp-dp-500x500",
  },
  "whatsapp-status-resizer": {
    slug: "whatsapp-status-resizer",
    label: "WhatsApp Status",
    width: 1080,
    height: 1920,
    fileNameSuffix: "whatsapp-status-1080x1920",
  },
  "youtube-banner-resizer": {
    slug: "youtube-banner-resizer",
    label: "YouTube Banner",
    width: 2560,
    height: 1440,
    fileNameSuffix: "youtube-banner-2560x1440",
  },
  "youtube-thumbnail-resizer": {
    slug: "youtube-thumbnail-resizer",
    label: "YouTube Thumbnail",
    width: 1280,
    height: 720,
    fileNameSuffix: "youtube-thumbnail-1280x720",
  },
};

export const FAVICON_SIZES = [16, 24, 32, 48, 64, 96, 128, 180, 192, 256, 512];

export const ASPECT_RATIO_PRESETS = [
  { id: "1:1", label: "1:1 Square", ratio: 1 },
  { id: "4:3", label: "4:3 Standard", ratio: 4 / 3 },
  { id: "3:2", label: "3:2 Photo", ratio: 3 / 2 },
  { id: "16:9", label: "16:9 Wide", ratio: 16 / 9 },
  { id: "21:9", label: "21:9 Ultrawide", ratio: 21 / 9 },
  { id: "4:5", label: "4:5 Portrait", ratio: 4 / 5 },
  { id: "3:4", label: "3:4 Portrait", ratio: 3 / 4 },
  { id: "9:16", label: "9:16 Story", ratio: 9 / 16 },
  { id: "2:3", label: "2:3 Pin", ratio: 2 / 3 },
];

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export interface LayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function computeCropRect(
  width: number,
  height: number,
  ratio: number,
  focusX = 0.5,
  focusY = 0.5
): LayoutRect {
  const safeRatio = ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
  const imageRatio = width / height;
  let cropWidth = width;
  let cropHeight = height;
  if (imageRatio > safeRatio) {
    cropWidth = Math.max(1, Math.round(height * safeRatio));
  } else {
    cropHeight = Math.max(1, Math.round(width / safeRatio));
  }
  cropWidth = Math.min(width, cropWidth);
  cropHeight = Math.min(height, cropHeight);
  const fx = clampNumber(focusX, 0, 1);
  const fy = clampNumber(focusY, 0, 1);
  return {
    x: Math.round((width - cropWidth) * fx),
    y: Math.round((height - cropHeight) * fy),
    width: cropWidth,
    height: cropHeight,
  };
}

export function computeContainRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): LayoutRect {
  const scale = Math.min(dstWidth / srcWidth, dstHeight / srcHeight);
  const width = Math.max(1, Math.round(srcWidth * scale));
  const height = Math.max(1, Math.round(srcHeight * scale));
  return {
    x: Math.round((dstWidth - width) / 2),
    y: Math.round((dstHeight - height) / 2),
    width,
    height,
  };
}

export function computeCoverRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): LayoutRect {
  const scale = Math.max(dstWidth / srcWidth, dstHeight / srcHeight);
  const width = srcWidth * scale;
  const height = srcHeight * scale;
  return {
    x: (dstWidth - width) / 2,
    y: (dstHeight - height) / 2,
    width,
    height,
  };
}

export interface TileRect extends LayoutRect {
  row: number;
  col: number;
}

export function computeSplitRects(
  width: number,
  height: number,
  rows: number,
  cols: number
): TileRect[] {
  const safeRows = Math.max(1, Math.round(rows));
  const safeCols = Math.max(1, Math.round(cols));
  const tiles: TileRect[] = [];
  for (let row = 0; row < safeRows; row += 1) {
    const y0 = Math.round((row * height) / safeRows);
    const y1 = Math.round(((row + 1) * height) / safeRows);
    for (let col = 0; col < safeCols; col += 1) {
      const x0 = Math.round((col * width) / safeCols);
      const x1 = Math.round(((col + 1) * width) / safeCols);
      if (x1 > x0 && y1 > y0) {
        tiles.push({
          row,
          col,
          x: x0,
          y: y0,
          width: x1 - x0,
          height: y1 - y0,
        });
      }
    }
  }
  return tiles;
}

export interface MergeSource {
  width: number;
  height: number;
}

export interface MergePlacement extends LayoutRect {
  index: number;
  sourceX: number;
  sourceY: number;
  sourceWidth: number;
  sourceHeight: number;
}

export interface MergeLayout {
  width: number;
  height: number;
  placements: MergePlacement[];
}

export function computeMergeLayout(
  sources: MergeSource[],
  direction: "horizontal" | "vertical",
  options: { gap?: number; padding?: number; matchSize?: boolean } = {}
): MergeLayout {
  if (sources.length === 0) return { width: 0, height: 0, placements: [] };
  const gap = Math.max(0, Math.round(options.gap ?? 0));
  const padding = Math.max(0, Math.round(options.padding ?? 0));
  const matchSize = Boolean(options.matchSize);
  const sizes = sources.map((source) => ({ ...source }));
  const placements: MergePlacement[] = [];

  if (direction === "horizontal") {
    const maxHeight = Math.max(...sizes.map((s) => s.height));
    let cursor = padding;
    sizes.forEach((source, index) => {
      const scale = matchSize ? maxHeight / source.height : 1;
      const targetHeight = Math.max(1, Math.round(source.height * scale));
      const targetWidth = Math.max(1, Math.round(source.width * scale));
      placements.push({
        index,
        sourceX: 0,
        sourceY: 0,
        sourceWidth: source.width,
        sourceHeight: source.height,
        x: cursor,
        y: padding + Math.round((maxHeight - targetHeight) / 2),
        width: targetWidth,
        height: targetHeight,
      });
      cursor += targetWidth + gap;
    });
    const contentWidth = cursor - gap;
    return {
      width: contentWidth + padding * 2,
      height: maxHeight + padding * 2,
      placements,
    };
  }

  const maxWidth = Math.max(...sizes.map((s) => s.width));
  let cursor = padding;
  sizes.forEach((source, index) => {
    const scale = matchSize ? maxWidth / source.width : 1;
    const targetWidth = Math.max(1, Math.round(source.width * scale));
    const targetHeight = Math.max(1, Math.round(source.height * scale));
    placements.push({
      index,
      sourceX: 0,
      sourceY: 0,
      sourceWidth: source.width,
      sourceHeight: source.height,
      x: padding + Math.round((maxWidth - targetWidth) / 2),
      y: cursor,
      width: targetWidth,
      height: targetHeight,
    });
    cursor += targetHeight + gap;
  });
  const contentHeight = cursor - gap;
  return {
    width: maxWidth + padding * 2,
    height: contentHeight + padding * 2,
    placements,
  };
}

export function computeTargetDimensions(
  width: number,
  height: number,
  ratio: number
): { width: number; height: number } {
  const safeRatio = ratio > 0 && Number.isFinite(ratio) ? ratio : 1;
  if (safeRatio >= 1) {
    const targetWidth = Math.max(1, Math.round(width));
    return {
      width: targetWidth,
      height: Math.max(1, Math.round(targetWidth / safeRatio)),
    };
  }
  const targetHeight = Math.max(1, Math.round(height));
  return {
    width: Math.max(1, Math.round(targetHeight * safeRatio)),
    height: targetHeight,
  };
}

export function deriveShareRatio(
  width: number,
  height: number,
  maxEdge = 64
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function parseHexColor(
  value: string
): { r: number; g: number; b: number } | null {
  const clean = value.replace("#", "").trim();
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((char) => char + char)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) return null;
  return {
    r: parseInt(expanded.slice(0, 2), 16),
    g: parseInt(expanded.slice(2, 4), 16),
    b: parseInt(expanded.slice(4, 6), 16),
  };
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const color = parseHexColor(hex) ?? { r: 0, g: 0, b: 0 };
  const safeAlpha = clampNumber(alpha, 0, 1);
  return `rgba(${color.r}, ${color.g}, ${color.b}, ${safeAlpha.toFixed(3)})`;
}

export function formatInchesLabel(
  widthPx: number,
  heightPx: number,
  dpi: number
): string {
  const safeDpi = Math.max(1, dpi);
  const w = widthPx / safeDpi;
  const h = heightPx / safeDpi;
  return `${w.toFixed(2)} × ${h.toFixed(2)} in (${(w * 2.54).toFixed(1)} × ${(h * 2.54).toFixed(1)} cm)`;
}
