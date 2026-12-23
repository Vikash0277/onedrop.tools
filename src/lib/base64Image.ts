export interface ImageTypeInfo {
  mime: string;
  extension: string;
}

export interface DecodedBase64Image extends ImageTypeInfo {
  bytes: Uint8Array;
  byteLength: number;
  dataUrl: string;
  fromDataUrl: boolean;
  declaredMime: string | null;
}

const MAX_ENCODED_LENGTH = 30_000_000;
const MAX_DECODED_BYTES = 20 * 1024 * 1024;

const MIME_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/bmp": "bmp",
  "image/svg+xml": "svg",
  "image/avif": "avif",
  "image/x-icon": "ico",
  "image/vnd.microsoft.icon": "ico",
  "image/tiff": "tiff",
};

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((value, index) => bytes[offset + index] === value);
}

function asciiAt(bytes: Uint8Array, offset: number, length: number): string {
  return new TextDecoder("latin1").decode(bytes.slice(offset, offset + length));
}

export function sniffImageType(bytes: Uint8Array): ImageTypeInfo | null {
  if (bytes.length === 0) return null;
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: "image/png", extension: "png" };
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { mime: "image/jpeg", extension: "jpg" };
  }
  const head6 = asciiAt(bytes, 0, 6);
  if (head6 === "GIF87a" || head6 === "GIF89a") {
    return { mime: "image/gif", extension: "gif" };
  }
  if (
    asciiAt(bytes, 0, 4) === "RIFF" &&
    asciiAt(bytes, 8, 4) === "WEBP"
  ) {
    return { mime: "image/webp", extension: "webp" };
  }
  if (startsWith(bytes, [0x42, 0x4d])) {
    return { mime: "image/bmp", extension: "bmp" };
  }
  if (startsWith(bytes, [0x00, 0x00, 0x01, 0x00])) {
    return { mime: "image/x-icon", extension: "ico" };
  }
  if (startsWith(bytes, [0x49, 0x49, 0x2a, 0x00]) || startsWith(bytes, [0x4d, 0x4d, 0x00, 0x2a])) {
    return { mime: "image/tiff", extension: "tiff" };
  }
  if (asciiAt(bytes, 4, 4) === "ftyp") {
    const brand = asciiAt(bytes, 8, 4);
    if (brand === "avif" || brand === "avis") {
      return { mime: "image/avif", extension: "avif" };
    }
  }
  const textHead = new TextDecoder("utf-8", { fatal: false })
    .decode(bytes.slice(0, 1024))
    .replace(/^\uFEFF/, "")
    .trimStart();
  if (/<svg[\s>]/i.test(textHead) && /^(<\?xml|<svg|<!DOCTYPE svg)/i.test(textHead)) {
    return { mime: "image/svg+xml", extension: "svg" };
  }
  return null;
}

export function decodeBase64Image(raw: string): DecodedBase64Image {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Paste Base64 data or a data URL first.");

  let payload = trimmed;
  let declaredMime: string | null = null;
  let fromDataUrl = false;

  if (/^data:/i.test(trimmed)) {
    const match = /^data:([^,]*),([\s\S]*)$/i.exec(trimmed);
    if (!match) throw new Error("This data URL could not be parsed.");
    const meta = match[1];
    if (!/;base64(?:;|$)/i.test(meta)) {
      throw new Error("Data URLs must use base64 encoding, for example data:image/png;base64,...");
    }
    const mimePart = meta.split(";")[0]?.trim().toLowerCase() ?? "";
    declaredMime = mimePart || null;
    if (declaredMime && !declaredMime.startsWith("image/")) {
      throw new Error("That data URL is not an image type.");
    }
    payload = match[2];
    fromDataUrl = true;
  }

  let clean = payload.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  clean = clean.replace(/=+$/, "");
  if (!clean) throw new Error("Paste Base64 data or a data URL first.");
  if (clean.length > MAX_ENCODED_LENGTH) {
    throw new Error("This Base64 string is too large to decode in the browser.");
  }
  if (!/^[A-Za-z0-9+/]+$/.test(clean)) {
    throw new Error("This does not look like valid Base64 data.");
  }
  if (clean.length % 4 === 1) {
    throw new Error("This Base64 data has an invalid length.");
  }

  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error("This Base64 data could not be decoded.");
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  if (bytes.length === 0) throw new Error("The decoded data is empty.");
  if (bytes.length > MAX_DECODED_BYTES) {
    throw new Error("The decoded image is larger than 20 MB.");
  }

  const sniffed = sniffImageType(bytes);
  const normalizedDeclared = declaredMime === "image/jpg" ? "image/jpeg" : declaredMime;
  const info: ImageTypeInfo | null =
    sniffed ??
    (normalizedDeclared && MIME_EXTENSIONS[normalizedDeclared]
      ? {
          mime: normalizedDeclared,
          extension: MIME_EXTENSIONS[normalizedDeclared],
        }
      : null);

  if (!info) {
    throw new Error(
      "Could not recognise this Base64 data as an image. Supported formats include PNG, JPG, WebP, GIF, SVG, BMP, AVIF and ICO."
    );
  }

  return {
    ...info,
    bytes,
    byteLength: bytes.length,
    dataUrl: `data:${info.mime};base64,${padded}`,
    fromDataUrl,
    declaredMime: normalizedDeclared,
  };
}
