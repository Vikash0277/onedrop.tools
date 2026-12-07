const pendingFiles = new Map<string, File[]>();
const pendingTexts = new Map<string, string>();

export function setPendingFile(slug: string, file: File): void {
  pendingFiles.set(slug, [file]);
}

export function setPendingFiles(slug: string, files: File[]): void {
  pendingFiles.set(slug, files);
}

export function consumePendingFile(slug: string): File | null {
  const files = pendingFiles.get(slug);
  if (!files?.length) return null;
  pendingFiles.delete(slug);
  return files[0];
}

export function consumePendingFiles(slug: string): File[] {
  const files = pendingFiles.get(slug) ?? [];
  if (files.length) {
    pendingFiles.delete(slug);
  }
  return files;
}

export function setPendingText(slug: string, text: string): void {
  pendingTexts.set(slug, text);
}

export function consumePendingText(slug: string): string | null {
  const text = pendingTexts.get(slug) ?? null;
  if (text !== null) {
    pendingTexts.delete(slug);
  }
  return text;
}
