/**
 * Lightweight metadata probe used by the Remove EXIF Data tool.
 * Returns true when the bytes contain a JPEG EXIF header or an XMP packet.
 */
export function hasExifOrXmpMetadata(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length - 5, 512 * 1024);
  for (let index = 0; index < limit; index += 1) {
    if (
      bytes[index] === 0x45 &&
      bytes[index + 1] === 0x78 &&
      bytes[index + 2] === 0x69 &&
      bytes[index + 3] === 0x66 &&
      bytes[index + 4] === 0x00 &&
      bytes[index + 5] === 0x00
    ) {
      return true;
    }
    if (
      bytes[index] === 0x3c &&
      bytes[index + 1] === 0x78 &&
      bytes[index + 2] === 0x3a &&
      bytes[index + 3] === 0x78 &&
      bytes[index + 4] === 0x6d &&
      bytes[index + 5] === 0x70
    ) {
      return true;
    }
  }
  return false;
}
