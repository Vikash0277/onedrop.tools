export type PhotoSizePresetId =
  | "in"
  | "us"
  | "uk"
  | "cn"
  | "aadhaar"
  | "pan"
  | "signature";

export type PhotoSizeUnit = "mm" | "in" | "px";

export interface PhotoSizePreset {
  id: PhotoSizePresetId;
  /** Full descriptive label used in summaries and file names. */
  label: string;
  /** Short label shown on size preset chips. */
  chipLabel: string;
  /** Width in the unit below. */
  width: number;
  /** Height in the unit below. */
  height: number;
  unit: PhotoSizeUnit;
  /** Maximum upload size in kilobytes, where the authority publishes a cap. */
  maxKb?: number;
  /** Head height (crown to chin) as a fraction of the photo height. */
  headSizeRatio: { min: number; max: number };
  /** Eye line position as a fraction of the photo height measured from the top. */
  eyeLineRatio: { min: number; max: number };
  /** Official source where the photo requirements are published. */
  officialSourceName: string;
  officialSourceUrl: string;
  /** `contain` keeps the full image visible (used for signature strips). */
  fit: "cover" | "contain";
  /** Portrait presets support face landmarks and background cutout checks. */
  smartChecks: boolean;
}

export const PHOTO_DPI = 300;

export const PHOTO_SIZE_PRESETS: readonly PhotoSizePreset[] = [
  {
    id: "in",
    label: "India / Schengen 35×45 mm",
    chipLabel: "35×45 mm",
    width: 35,
    height: 45,
    unit: "mm",
    headSizeRatio: { min: 0.68, max: 0.8 },
    eyeLineRatio: { min: 0.36, max: 0.46 },
    officialSourceName: "Passport Seva (Ministry of External Affairs)",
    officialSourceUrl: "https://www.passportindia.gov.in/",
    fit: "cover",
    smartChecks: true,
  },
  {
    id: "us",
    label: "US / Canada 2×2 in (51×51 mm)",
    chipLabel: "2×2 in",
    width: 2,
    height: 2,
    unit: "in",
    headSizeRatio: { min: 0.5, max: 0.69 },
    eyeLineRatio: { min: 0.31, max: 0.44 },
    officialSourceName: "U.S. Department of State",
    officialSourceUrl:
      "https://travel.state.gov/content/travel/en/passports/how-apply/photos.html",
    fit: "cover",
    smartChecks: true,
  },
  {
    id: "uk",
    label: "UK / Australia 35×45 mm",
    chipLabel: "UK 35×45",
    width: 35,
    height: 45,
    unit: "mm",
    headSizeRatio: { min: 0.64, max: 0.76 },
    eyeLineRatio: { min: 0.36, max: 0.47 },
    officialSourceName: "GOV.UK",
    officialSourceUrl: "https://www.gov.uk/photos-for-passports",
    fit: "cover",
    smartChecks: true,
  },
  {
    id: "cn",
    label: "China 33×48 mm",
    chipLabel: "33×48 mm",
    width: 33,
    height: 48,
    unit: "mm",
    headSizeRatio: { min: 0.58, max: 0.7 },
    eyeLineRatio: { min: 0.34, max: 0.46 },
    officialSourceName: "National Immigration Administration",
    officialSourceUrl: "https://www.nia.gov.cn/",
    fit: "cover",
    smartChecks: true,
  },
  {
    id: "aadhaar",
    label: "Aadhaar photo 200×230 px (max 50 KB)",
    chipLabel: "Aadhaar 200×230",
    width: 200,
    height: 230,
    unit: "px",
    maxKb: 50,
    headSizeRatio: { min: 0.55, max: 0.75 },
    eyeLineRatio: { min: 0.34, max: 0.48 },
    officialSourceName: "UIDAI",
    officialSourceUrl: "https://uidai.gov.in/",
    fit: "cover",
    smartChecks: true,
  },
  {
    id: "pan",
    label: "PAN card photo 213×213 px (max 30 KB)",
    chipLabel: "PAN 213×213",
    width: 213,
    height: 213,
    unit: "px",
    maxKb: 30,
    headSizeRatio: { min: 0.55, max: 0.75 },
    eyeLineRatio: { min: 0.34, max: 0.48 },
    officialSourceName: "Income Tax Department",
    officialSourceUrl: "https://www.incometax.gov.in/",
    fit: "cover",
    smartChecks: true,
  },
  {
    id: "signature",
    label: "Form signature 140×60 px (max 20 KB)",
    chipLabel: "Signature 140×60",
    width: 140,
    height: 60,
    unit: "px",
    maxKb: 20,
    headSizeRatio: { min: 0.2, max: 0.9 },
    eyeLineRatio: { min: 0.3, max: 0.7 },
    officialSourceName: "Income Tax Department",
    officialSourceUrl: "https://www.incometax.gov.in/",
    fit: "contain",
    smartChecks: false,
  },
] as const;

export const DEFAULT_PHOTO_PRESET_ID: PhotoSizePresetId = "in";

export function getPhotoSizePreset(
  id: string | undefined
): PhotoSizePreset {
  return (
    PHOTO_SIZE_PRESETS.find((preset) => preset.id === id) ??
    PHOTO_SIZE_PRESETS[0]
  );
}

export const PHOTO_BACKGROUND_SWATCHES = [
  { name: "White", hex: "#ffffff" },
  { name: "Off-white", hex: "#f4f3ee" },
  { name: "Light blue", hex: "#d8e6f5" },
  { name: "Light grey", hex: "#e2e5e9" },
  { name: "Red", hex: "#c62828" },
] as const;

export type PhotoBackgroundSwatch =
  (typeof PHOTO_BACKGROUND_SWATCHES)[number];

/** Plain backdrop used when no replacement colour is chosen. */
export const DEFAULT_PHOTO_BACKGROUND = PHOTO_BACKGROUND_SWATCHES[0].hex;
