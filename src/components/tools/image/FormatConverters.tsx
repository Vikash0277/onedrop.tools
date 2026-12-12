"use client";

import { ImageFormatConverter } from "@/components/tools/image/ImageFormatConverter";

export function PngToJpgConverter() {
  return (
    <ImageFormatConverter
      pendingKey="png-to-jpg"
      target="image/jpeg"
      accept="image/png,.png"
      hint="PNG in · JPG out · transparency flattened to your chosen background"
    />
  );
}

export function JpgToPngConverter() {
  return (
    <ImageFormatConverter
      pendingKey="jpg-to-png"
      target="image/png"
      accept="image/jpeg,.jpg,.jpeg"
      hint="JPG / JPEG in · lossless PNG out"
    />
  );
}

export function WebpToPngConverter() {
  return (
    <ImageFormatConverter
      pendingKey="webp-to-png"
      target="image/png"
      accept="image/webp,.webp"
      hint="WebP in · PNG out · transparency preserved"
    />
  );
}
