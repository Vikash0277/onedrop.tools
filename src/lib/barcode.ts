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

// Code 128B patterns (module widths for alternating bar/space runs)
const CODE128_PATTERNS = [
  "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
  "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
  "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
  "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
  "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
  "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
  "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
  "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
  "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
  "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
  "114131","311141","411131","211412","211214","211232","2331112",
];

export function encodeCode128B(input: string, narrowWidth = 1.6): EncodedBarcode {
  const clean = input.replace(/[\r\n]+/g, " ").trim();
  if (!clean) {
    throw new Error("Enter a value to encode as a barcode.");
  }
  const values: number[] = [];
  for (const char of clean) {
    const code = char.charCodeAt(0);
    if (code < 32 || code > 126) {
      throw new Error("Code 128B supports standard ASCII letters, digits and punctuation.");
    }
    values.push(code - 32);
  }

  const start = 104;
  let checksum = start;
  values.forEach((value, index) => {
    checksum += value * (index + 1);
  });
  checksum %= 103;

  const symbols = [start, ...values, checksum, 106];
  const bars: BarcodeBar[] = [];
  let cursor = 0;

  for (const symbol of symbols) {
    const pattern = CODE128_PATTERNS[symbol];
    for (let index = 0; index < pattern.length; index += 1) {
      const width = Number(pattern[index]) * narrowWidth;
      if (index % 2 === 0) {
        bars.push({ x: cursor, width });
      }
      cursor += width;
    }
  }

  return {
    bars,
    totalWidth: cursor,
    normalizedText: clean,
  };
}
