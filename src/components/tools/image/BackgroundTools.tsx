"use client";

import { BackgroundRemovalStudio } from "@/components/tools/image/BackgroundRemovalStudio";

export function BackgroundRemover() {
  return <BackgroundRemovalStudio variant="remover" />;
}

export function BackgroundColorChanger() {
  return <BackgroundRemovalStudio variant="color-changer" />;
}

export function PngBackgroundRemover() {
  return <BackgroundRemovalStudio variant="png" />;
}

export function TransparentBackgroundMaker({
  slug,
}: {
  slug: string;
}) {
  return <BackgroundRemovalStudio variant="remover" slug={slug} />;
}
