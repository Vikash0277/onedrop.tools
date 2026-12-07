// Client-side Code 39 & Code 128B barcode encoder (zero external dependencies)

const CODE39_PATTERNS: Record<string, string> = {
  "0": "nnnwwnwnn",
  "1": "wnnwnnnnw",
  "2": "nnwwnnnnw",
  "3": "wnwwnnnnn",
  "4": "nnnwwnnnw",
  "5": "wnnwwnnnn",
  "6": "nnwwwnnnn",
  "7": "nnnwnnwnw",
  "8": "wnnwnnwnn",
  "9": "nnwwnnwnn",
  A: "wnnnnwnnw",
  B: "nnwnnwnnw",
  C: "wnwnnwnnn",
  D: "nnnnwwnnw",
  E: "wnnnwwnnn",
  F: "nnwnwwnnn",
  G: "nnnnnwwnw",
  H: "wnnnnwwnn",
  I: "nnwnnwwnn",
  J: "nnnnwwwnn",
  K: "wnnnnnnww",
  L: "nnwnnnnww",
  M: "wnwnnnnwn",
  N: "nnnnwnnww",
  O: "wnnnwnnwn",
  P: "nnwnwnnwn",
  Q: "nnnnnnwww",
  R: "wnnnnnwwn",
  S: "nnwnnnwwn",
  T: "nnnnwnwwn",
  U: "wwnnnnnnw",
  V: "nwwnnnnnw",
  W: "wwwnnnnnn",
  X: "nwnnwnnnw",
  Y: "wwnnwnnnn",
  Z: "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  "$": "nwnwnwnnn",
  "/": "nwnwnnnwn",
  "+": "nwnnnwnwn",
  "%": "nnnwnwnwn",
  "*": "nwnnwnwnn",
};

export interface BarcodeBar {
  x: number;
  width: number;
}

export interface EncodedBarcode {
  bars: BarcodeBar[];
  totalWidth: number;
  normalizedText: string;
}

export function encodeCode39(
  input: string,
  narrowWidth = 2,
  wideMultiplier = 2.5
): EncodedBarcode {
  const clean = input
    .toUpperCase()
    .split("")
    .filter((ch) => ch in CODE39_PATTERNS && ch !== "*")
    .join("");
  const payload = clean || "ONEDROP";
  const full = `*${payload}*`;

  const bars: BarcodeBar[] = [];
  let cursor = 0;
  const wideWidth = narrowWidth * wideMultiplier;

  for (let c = 0; c < full.length; c++) {
    const pattern = CODE39_PATTERNS[full[c]];
    for (let i = 0; i < pattern.length; i++) {
      const w = pattern[i] === "w" ? wideWidth : narrowWidth;
      if (i % 2 === 0) {
        bars.push({ x: cursor, width: w });
      }
      cursor += w;
    }
    // Inter-character narrow space
    cursor += narrowWidth;
  }

  return {
    bars,
    totalWidth: cursor,
    normalizedText: payload,
  };
}
