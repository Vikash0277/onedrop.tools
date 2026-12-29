import type { ToolDefinition } from "./tools";

type Category = ToolDefinition["category"];
type Icon = ToolDefinition["iconName"];

interface ToolMeta {
  slug: string;
  name: string;
  category: Category;
  icon: Icon;
  summary: string;
}

const PHASE_30_META: ToolMeta[] = [
  { slug: "favicon-from-text", name: "Favicon from Text", category: "design", icon: "ImageDown", summary: "Create a simple SVG favicon from one or two letters and custom colours" },
  { slug: "flyer-maker-simple", name: "Flyer Maker Simple", category: "design", icon: "FileType", summary: "Design a clean event flyer with headline, subtitle and colour accents" },
  { slug: "font-pairing-ideas", name: "Font Pairing Ideas", category: "design", icon: "AlignLeft", summary: "Suggest heading and body font pairings for a mood or industry" },
  { slug: "instagram-story-maker", name: "Instagram Story Maker", category: "design", icon: "AppWindow", summary: "Build a vertical story graphic with bold typography and gradients" },
  { slug: "logo-text-maker", name: "Logo Text Maker", category: "design", icon: "Palette", summary: "Create a text based logo with an optional geometric brand mark" },
  { slug: "mockup-phone-screenshot-frame", name: "Mockup Phone Screenshot Frame", category: "design", icon: "AppWindow", summary: "Place a local screenshot inside a phone frame and export a PNG mockup" },
  { slug: "name-badge-maker", name: "Name Badge Maker", category: "design", icon: "FileBadge", summary: "Generate a printable name badge with name, role and organization fields" },
  { slug: "noise-texture-generator", name: "Noise Texture Generator", category: "design", icon: "Palette", summary: "Create a repeatable SVG grain texture with seed and density controls" },
  { slug: "og-image-maker", name: "OG Image Maker", category: "design", icon: "Image", summary: "Compose a 1200 by 630 social sharing card with headline and accent" },
  { slug: "poster-maker-simple", name: "Poster Maker Simple", category: "design", icon: "Image", summary: "Make a simple poster graphic with title, subtitle and footer text" },
  { slug: "simple-logo-maker", name: "Simple Logo Maker", category: "design", icon: "Palette", summary: "Design a compact wordmark logo with tagline, colours and mark shape" },
  { slug: "svg-wave-generator", name: "SVG Wave Generator", category: "design", icon: "Palette", summary: "Generate layered SVG wave shapes with adjustable height and frequency" },
  { slug: "tailwind-color-shades-generator", name: "Tailwind Color Shades Generator", category: "design", icon: "Palette", summary: "Build a fifty to nine hundred fifty colour scale and Tailwind CSS variables" },
  { slug: "wave-divider-generator", name: "Wave Divider Generator", category: "design", icon: "Palette", summary: "Create a decorative SVG wave divider to place between page sections" },
  { slug: "youtube-thumbnail-maker", name: "YouTube Thumbnail Maker", category: "design", icon: "Image", summary: "Craft a 1280 by 720 thumbnail with a bold headline and accent colour" },
  { slug: "alarm-clock-online", name: "Alarm Clock Online", category: "utilities", icon: "Clock", summary: "Set a browser alarm with a local beep, live clock and stop control" },
  { slug: "anniversary-calculator", name: "Anniversary Calculator", category: "utilities", icon: "CalendarClock", summary: "Calculate elapsed years, months and days since a special start date" },
  { slug: "birthday-countdown-timer", name: "Birthday Countdown Timer", category: "utilities", icon: "CalendarClock", summary: "Count down days, hours, minutes and seconds to the next birthday" },
  { slug: "date-to-day-converter", name: "Date to Day Converter", category: "utilities", icon: "CalendarClock", summary: "Find the weekday, day of year, quarter and week number for a date" },
  { slug: "day-of-week-calculator", name: "Day of Week Calculator", category: "utilities", icon: "CalendarClock", summary: "Check which day of the week any calendar date falls on" },
  { slug: "hijri-date-converter", name: "Hijri Date Converter", category: "utilities", icon: "CalendarClock", summary: "Convert between Gregorian and Hijri dates with an estimation notice" },
  { slug: "hours-calculator", name: "Hours Calculator", category: "utilities", icon: "Clock", summary: "Calculate worked hours between two times with an unpaid break deducted" },
  { slug: "julian-date-converter", name: "Julian Date Converter", category: "utilities", icon: "CalendarClock", summary: "Convert dates between the Gregorian and Julian calendars with day number" },
  { slug: "leap-year-checker", name: "Leap Year Checker", category: "utilities", icon: "CalendarClock", summary: "Check whether a year is a leap year and see nearby leap years" },
  { slug: "military-time-converter", name: "Military Time Converter", category: "utilities", icon: "Clock", summary: "Convert between twenty four hour and twelve hour clock times" },
];

const PHASE_31_META: ToolMeta[] = [
  { slug: "moon-phase-calculator", name: "Moon Phase Calculator", category: "utilities", icon: "Clock", summary: "Estimate the lunar phase, age and illumination for a date and time" },
  { slug: "retirement-date-calculator", name: "Retirement Date Calculator", category: "utilities", icon: "CalendarClock", summary: "Find a retirement date from birth date and target retirement age" },
  { slug: "subtract-days-from-date-calculator", name: "Subtract Days from Date Calculator", category: "utilities", icon: "CalendarClock", summary: "Subtract a number of days from a date and view the resulting weekday" },
  { slug: "sunrise-sunset-offline-table", name: "Sunrise Sunset Offline Table", category: "utilities", icon: "Clock", summary: "Estimate seven days of sunrise, sunset and daylight for your coordinates" },
  { slug: "time-card-calculator", name: "Time Card Calculator", category: "utilities", icon: "Calculator", summary: "Total weekly hours, overtime and pay from daily hours and an hourly rate" },
  { slug: "time-duration-calculator", name: "Time Duration Calculator", category: "utilities", icon: "Clock", summary: "Calculate hours, minutes and seconds between two times of day" },
  { slug: "timer-online", name: "Timer Online", category: "utilities", icon: "Clock", summary: "Run a countdown timer with pause, resume, reset and a local beep" },
  { slug: "unix-time-now", name: "Unix Time Now", category: "utilities", icon: "Clock", summary: "Show the current Unix timestamp in seconds and milliseconds" },
  { slug: "zodiac-sign-finder", name: "Zodiac Sign Finder", category: "utilities", icon: "CalendarClock", summary: "Find the zodiac sign, element and date range from a birth date" },
  { slug: "bitcoin-qr-code-generator", name: "Bitcoin QR Code Generator", category: "utilities", icon: "QrCode", summary: "Create a Bitcoin payment QR code with address, amount, label and message" },
  { slug: "code128-generator", name: "Code 128 Generator", category: "utilities", icon: "Barcode", summary: "Generate a Code 128 barcode with adjustable scale and height" },
  { slug: "code39-generator", name: "Code 39 Generator", category: "utilities", icon: "Barcode", summary: "Generate a Code 39 barcode for uppercase letters, digits and symbols" },
  { slug: "data-matrix-generator", name: "Data Matrix Generator", category: "utilities", icon: "Barcode", summary: "Create a compact two dimensional Data Matrix barcode as PNG or SVG" },
  { slug: "ean13-generator", name: "EAN-13 Generator", category: "utilities", icon: "Barcode", summary: "Build an EAN-13 retail barcode and calculate its check digit" },
  { slug: "event-qr-code-generator", name: "Event QR Code Generator", category: "utilities", icon: "QrCode", summary: "Create a calendar event QR code with title, dates, location and notes" },
  { slug: "isbn-barcode-generator", name: "ISBN Barcode Generator", category: "utilities", icon: "Barcode", summary: "Convert an ISBN-10 or ISBN-13 into a scannable book barcode" },
  { slug: "location-qr-code-generator", name: "Location QR Code Generator", category: "utilities", icon: "QrCode", summary: "Encode latitude, longitude and an optional place label as a QR code" },
  { slug: "mailto-link-generator", name: "Mailto Link Generator", category: "utilities", icon: "QrCode", summary: "Create a mailto QR code with recipient, subject and message body" },
  { slug: "pdf-qr-code-generator-link", name: "PDF QR Code Generator Link", category: "utilities", icon: "QrCode", summary: "Turn an online PDF link into a QR code with an optional label" },
  { slug: "pdf417-generator", name: "PDF417 Generator", category: "utilities", icon: "Barcode", summary: "Generate a stacked PDF417 barcode for IDs, shipping and tickets" },
  { slug: "phone-qr-code-generator", name: "Phone QR Code Generator", category: "utilities", icon: "QrCode", summary: "Encode a phone number as a QR code that opens the dialler" },
  { slug: "qr-code-from-image-reader", name: "QR Code from Image Reader", category: "utilities", icon: "SearchCode", summary: "Decode a QR code from an uploaded image locally with jsQR" },
  { slug: "qr-code-with-logo", name: "QR Code with Logo", category: "utilities", icon: "QrCode", summary: "Add a centre logo to a high error correction QR code with colour options" },
  { slug: "social-media-qr-code-generator", name: "Social Media QR Code Generator", category: "utilities", icon: "QrCode", summary: "Create a QR code linking to a social media profile from a handle" },
  { slug: "telegram-link-generator", name: "Telegram Link Generator", category: "utilities", icon: "QrCode", summary: "Generate a Telegram profile QR code with an optional pre-filled message" },
];

const PHASE_32_META: ToolMeta[] = [
  { slug: "upc-a-generator", name: "UPC-A Generator", category: "utilities", icon: "Barcode", summary: "Generate a UPC-A retail barcode and verify its check digit" },
  { slug: "audio-player-online", name: "Audio Player Online", category: "utilities", icon: "ListChecks", summary: "Play a local audio file with speed controls and no uploads" },
  { slug: "audio-visualizer", name: "Audio Visualizer", category: "utilities", icon: "ListChecks", summary: "See live frequency bars while a local audio file plays" },
  { slug: "bpm-counter", name: "BPM Counter", category: "utilities", icon: "ListChecks", summary: "Tap a beat to measure tempo in beats per minute" },
  { slug: "metronome", name: "Metronome", category: "utilities", icon: "ListChecks", summary: "Keep time with an adjustable BPM metronome and accented first beat" },
  { slug: "online-piano", name: "Online Piano", category: "utilities", icon: "Key", summary: "Play a two octave browser piano with labelled notes and frequencies" },
  { slug: "speaker-test", name: "Speaker Test", category: "utilities", icon: "ListChecks", summary: "Check left, right and both speakers with a short test tone" },
  { slug: "srt-time-shifter", name: "SRT Time Shifter", category: "utilities", icon: "FileType", summary: "Shift every SRT subtitle cue earlier or later by a chosen number of seconds" },
  { slug: "srt-to-vtt", name: "SRT to VTT", category: "utilities", icon: "FileType", summary: "Convert SRT subtitles to WebVTT format for HTML5 video players" },
  { slug: "subtitle-editor", name: "Subtitle Editor", category: "utilities", icon: "FileType", summary: "Edit SRT or WebVTT subtitles with a live cue preview and normalization" },
  { slug: "tone-generator", name: "Tone Generator", category: "utilities", icon: "ListChecks", summary: "Generate a sine, square, triangle or sawtooth tone at any frequency" },
  { slug: "tuner-guitar", name: "Tuner Guitar", category: "utilities", icon: "ListChecks", summary: "Tune a guitar with reference string tones and microphone pitch detection" },
  { slug: "tuner-ukulele", name: "Tuner Ukulele", category: "utilities", icon: "ListChecks", summary: "Tune a ukulele using reference tones and a live microphone tuner" },
  { slug: "video-player-online", name: "Video Player Online", category: "utilities", icon: "AppWindow", summary: "Play a local video file with speed options and no server upload" },
  { slug: "vtt-to-srt", name: "VTT to SRT", category: "utilities", icon: "FileType", summary: "Convert WebVTT subtitles into SRT format ready for editors" },
  { slug: "webcam-recorder", name: "Webcam Recorder", category: "utilities", icon: "AppWindow", summary: "Record a webcam clip with audio in the browser and download it" },
  { slug: "white-noise-generator", name: "White Noise Generator", category: "utilities", icon: "ListChecks", summary: "Play locally synthesized white, pink or brown noise at a chosen volume" },
  { slug: "bookmark-manager-local", name: "Bookmark Manager Local", category: "utilities", icon: "Link2", summary: "Save and search useful links in private browser local storage" },
  { slug: "clipboard-history-local", name: "Clipboard History Local", category: "utilities", icon: "ListChecks", summary: "Keep a searchable history of copied snippets in local storage" },
  { slug: "drawing-pad", name: "Drawing Pad", category: "utilities", icon: "Palette", summary: "Sketch with pen, colour and eraser on a canvas and download a PNG" },
  { slug: "flowchart-maker-local", name: "Flowchart Maker Local", category: "utilities", icon: "Network", summary: "Build a vertical flowchart from steps and export it as an SVG file" },
  { slug: "habit-tracker-local", name: "Habit Tracker Local", category: "utilities", icon: "CalendarClock", summary: "Track weekly habits, tick off days and view current streaks" },
  { slug: "journal-local", name: "Journal Local", category: "utilities", icon: "FileCode2", summary: "Write dated journal entries stored only in this browser" },
  { slug: "kanban-board-local", name: "Kanban Board Local", category: "utilities", icon: "Table2", summary: "Organize tasks across to do, doing and done columns locally" },
  { slug: "mind-map-maker-local", name: "Mind Map Maker Local", category: "utilities", icon: "Network", summary: "Create a radial mind map from branches and download it as SVG" },
];

const RELATED: Record<Category, string[]> = {
  developer: ["json-formatter", "json-validator", "csv-to-json", "html-formatter", "base64-encoder-decoder", "regex-tester"],
  design: ["color-picker", "color-converter", "color-palette-generator", "css-formatter", "svg-optimizer", "box-shadow-generator"],
  utilities: ["percentage-calculator", "unit-converter", "random-number-generator", "password-generator", "emi-calculator", "sip-calculator"],
  business: ["gst-calculator", "invoice-generator", "profit-margin-calculator", "percentage-calculator"],
  pdf: ["merge-pdf", "split-pdf", "compress-pdf", "pdf-to-word"],
  image: ["image-resizer", "image-compressor", "png-to-jpg", "jpg-to-png"],
  text: ["word-counter", "character-counter", "case-converter", "text-diff-checker"],
  data: ["csv-formatter", "json-to-csv", "csv-to-json", "csv-validator"],
  security: ["password-generator", "jwt-decoder", "hash-generator", "uuid-generator"],
  health: ["bmi-calculator", "calorie-calculator", "water-intake-calculator", "age-calculator"],
  students: ["cgpa-to-percentage-calculator", "percentage-to-cgpa-calculator", "grade-calculator", "exam-score-calculator"],
  "real-estate": ["property-price-per-sq-ft-calculator", "home-loan-emi-calculator", "emi-calculator", "area-converter"],
  legal: ["rent-agreement-format", "legal-notice-generator", "privacy-policy-generator", "terms-and-conditions-generator"],
};

const EXTRA_RELATED: Record<string, string[]> = {
  audio: ["voice-recorder", "microphone-test", "screen-recorder", "webcam-test", "video-to-mp3"],
  subtitles: ["srt-time-shifter", "srt-to-vtt", "vtt-to-srt", "subtitle-editor", "video-player-online"],
  barcodes: ["barcode-generator", "barcode-scanner", "barcode-label-maker", "qr-code-generator"],
  qr: ["qr-code-generator", "qr-code-scanner", "barcode-generator", "link-to-qr-generator"],
  storage: ["drawing-pad", "bookmark-manager-local", "kanban-board-local", "journal-local", "habit-tracker-local"],
  time: ["age-calculator", "date-difference-calculator", "unix-timestamp-converter", "countdown-timer", "stopwatch"],
};

const PREVIEW_STATUS: Record<string, string> = {
  "language-arts": "ready",
};

function relatedFor(meta: ToolMeta): string[] {
  const slug = meta.slug;
  if (slug === "srt-time-shifter" || slug === "srt-to-vtt" || slug === "vtt-to-srt" || slug === "subtitle-editor") {
    return EXTRA_RELATED.subtitles.filter((item) => item !== slug).slice(0, 5);
  }
  if (meta.icon === "QrCode") {
    return EXTRA_RELATED.qr.filter((item) => item !== slug).slice(0, 4);
  }
  if (meta.icon === "Barcode") {
    return EXTRA_RELATED.barcodes.filter((item) => item !== slug).slice(0, 4);
  }
  if (
    [
      "bookmark-manager-local",
      "clipboard-history-local",
      "drawing-pad",
      "flowchart-maker-local",
      "habit-tracker-local",
      "journal-local",
      "kanban-board-local",
      "mind-map-maker-local",
    ].includes(slug)
  ) {
    return EXTRA_RELATED.storage.filter((item) => item !== slug).slice(0, 5);
  }
  if (
    [
      "audio-player-online",
      "audio-visualizer",
      "bpm-counter",
      "metronome",
      "online-piano",
      "speaker-test",
      "tone-generator",
      "tuner-guitar",
      "tuner-ukulele",
      "video-player-online",
      "webcam-recorder",
      "white-noise-generator",
    ].includes(slug)
  ) {
    return EXTRA_RELATED.audio.filter((item) => item !== slug).slice(0, 4);
  }
  if (meta.category === "utilities" && (slug.includes("date") || slug.includes("time") || slug.includes("day") || slug.includes("year") || slug.includes("moon") || slug.includes("sunrise") || slug.includes("zodiac") || slug.includes("birthday") || slug.includes("anniversary") || slug.includes("timer") || slug.includes("alarm") || slug.includes("retirement") || slug.includes("hours") || slug.includes("julian") || slug.includes("hijri"))) {
    return EXTRA_RELATED.time.filter((item) => item !== slug).slice(0, 4);
  }
  return RELATED[meta.category].filter((item) => item !== slug).slice(0, 4);
}

function fitDescription(name: string, summary: string): string {
  const clean = summary.charAt(0).toUpperCase() + summary.slice(1);
  let text = `Use ${name} in your browser to ${clean.charAt(0).toLowerCase()}${clean.slice(1)}. Inputs stay on your device with no uploads or sign-up; copy or download the result.`;
  while (text.length < 140) text += " Free and private.";
  if (text.length > 160) text = text.slice(0, 160);
  return text;
}

function previewLabel(name: string): string {
  return name.length <= 28 ? name : `${name.slice(0, 27).trimEnd()}…`;
}

function createTool(meta: ToolMeta): ToolDefinition {
  const { slug, name, category, icon, summary } = meta;
  const related = relatedFor(meta);
  void PREVIEW_STATUS;
  return {
    slug,
    name,
    shortDesc: `${summary.charAt(0).toUpperCase() + summary.slice(1)}. Runs locally in your browser with no uploads.`,
    category,
    keywords: [name.toLowerCase(), slug.replace(/-/g, " "), category, "browser tool"],
    acceptedExtensions: [],
    acceptedMimeTypes: [],
    span: "md",
    iconName: icon,
    preview: { kind: "badge", value: previewLabel(name), status: "ok" },
    seoTitle: name,
    seoDescription: fitDescription(name, summary),
    intro: `Use ${name} to ${summary.charAt(0).toLowerCase() + summary.slice(1)}. Everything runs entirely in your browser, so your input stays on your device and the result can be copied or downloaded without an account.`,
    howTo: [
      `Open ${name} and enter or load your input.`,
      "Adjust the available options and run the tool.",
      "Review the result, then copy or download it for later use.",
    ],
    related,
    faqs: [
      {
        question: `How does ${name} work?`,
        answer: `${summary.charAt(0).toUpperCase() + summary.slice(1)}. The tool processes your input in the browser and shows the result immediately.`,
      },
      {
        question: `Is my input uploaded when using ${name}?`,
        answer: "No. All processing happens locally in your browser, and your input is not sent to a server, stored or shared.",
      },
      {
        question: `Can I copy or download the result from ${name}?`,
        answer: "Yes. Use the copy or download controls beside the result to keep the output for your notes or project.",
      },
    ],
  };
}

export const PHASE_30_SLUGS = PHASE_30_META.map((m) => m.slug);
export const PHASE_31_SLUGS = PHASE_31_META.map((m) => m.slug);
export const PHASE_32_SLUGS = PHASE_32_META.map((m) => m.slug);

export const PHASE_30_32_TOOLS: ToolDefinition[] = [
  ...PHASE_30_META,
  ...PHASE_31_META,
  ...PHASE_32_META,
].map(createTool);
