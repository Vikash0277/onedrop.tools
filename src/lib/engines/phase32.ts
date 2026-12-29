export interface SubtitleCue {
  startMs: number;
  endMs: number;
  text: string;
}

export type SubtitleFormat = "srt" | "vtt";

function parseSubtitleTime(value: string): number {
  const clean = value.trim().replace(",", ".");
  const match = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?$/.exec(clean);
  if (!match) throw new Error(`Invalid subtitle timestamp: ${value}`);
  const hours = Number(match[1] ?? "0");
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const ms = Number((match[4] ?? "0").padEnd(3, "0").slice(0, 3));
  if (minutes > 59 || seconds > 59) throw new Error(`Invalid subtitle timestamp: ${value}`);
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
}

export function formatSrtTime(ms: number): string {
  const safe = Math.max(0, Math.round(ms));
  const hours = Math.floor(safe / 3600000);
  const minutes = Math.floor((safe % 3600000) / 60000);
  const seconds = Math.floor((safe % 60000) / 1000);
  const millis = safe % 1000;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")},${String(millis).padStart(3, "0")}`;
}

export function formatVttTime(ms: number): string {
  return formatSrtTime(ms).replace(",", ".");
}

function detectSubtitleFormat(input: string): SubtitleFormat {
  const trimmed = input.replace(/^\uFEFF/, "").trimStart();
  if (/^WEBVTT\b/i.test(trimmed)) return "vtt";
  return "srt";
}

export function parseSubtitleCues(input: string): { format: SubtitleFormat; cues: SubtitleCue[] } {
  const normalized = input.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const format = detectSubtitleFormat(normalized);
  const blocks = normalized.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const cues: SubtitleCue[] = [];
  for (const block of blocks) {
    if (/^WEBVTT\b/i.test(block) || /^NOTE\b/i.test(block) || /^STYLE\b/i.test(block)) continue;
    const lines = block.split("\n");
    const timeIndex = lines.findIndex((line) => line.includes("-->"));
    if (timeIndex < 0) continue;
    const [startPart, endPart] = lines[timeIndex].split("-->").map((part) => part.trim().split(/\s+/)[0]);
    const startMs = parseSubtitleTime(startPart);
    const endMs = parseSubtitleTime(endPart);
    if (endMs <= startMs) throw new Error("Subtitle cue end time must be after its start time.");
    const text = lines.slice(timeIndex + 1).join("\n").trim();
    cues.push({ startMs, endMs, text });
  }
  if (cues.length === 0) throw new Error("No subtitle cues were found. Paste an SRT or WebVTT file.");
  return { format, cues };
}

export function serializeSrt(cues: SubtitleCue[], startIndex = 1): string {
  if (cues.length === 0) throw new Error("Add at least one subtitle cue.");
  return cues
    .map((cue, index) => {
      if (cue.endMs <= cue.startMs) throw new Error("Subtitle cue end time must be after its start time.");
      return `${startIndex + index}\n${formatSrtTime(cue.startMs)} --> ${formatSrtTime(cue.endMs)}\n${cue.text}`;
    })
    .join("\n\n");
}

export function serializeVtt(cues: SubtitleCue[]): string {
  if (cues.length === 0) throw new Error("Add at least one subtitle cue.");
  const body = cues
    .map((cue) => {
      if (cue.endMs <= cue.startMs) throw new Error("Subtitle cue end time must be after its start time.");
      return `${formatVttTime(cue.startMs)} --> ${formatVttTime(cue.endMs)}\n${cue.text}`;
    })
    .join("\n\n");
  return `WEBVTT\n\n${body}`;
}

export function shiftSubtitleCues(cues: SubtitleCue[], offsetMs: number): SubtitleCue[] {
  if (!Number.isFinite(offsetMs)) throw new Error("Enter a valid shift in seconds.");
  return cues.map((cue) => ({
    ...cue,
    startMs: Math.max(0, Math.round(cue.startMs + offsetMs)),
    endMs: Math.max(0, Math.round(cue.endMs + offsetMs)),
  }));
}

export function convertSubtitle(input: string, target: SubtitleFormat, shiftSeconds = 0): {
  source: SubtitleFormat;
  output: string;
  cueCount: number;
} {
  const { format, cues } = parseSubtitleCues(input);
  if (!Number.isFinite(shiftSeconds)) throw new Error("Enter a valid shift in seconds.");
  const shifted = shiftSubtitleCues(cues, shiftSeconds * 1000).filter((cue) => cue.endMs > cue.startMs);
  if (shifted.length === 0) throw new Error("Every cue moved before zero. Choose a smaller negative shift.");
  return {
    source: format,
    output: target === "vtt" ? serializeVtt(shifted) : serializeSrt(shifted),
    cueCount: shifted.length,
  };
}

/* ── Audio helpers ──────────────────────────────────────────────────────── */

export function bpmFromTaps(timestampsMs: number[]): { bpm: number; averageIntervalMs: number; tapCount: number } {
  if (timestampsMs.length < 2) throw new Error("Tap at least twice to measure BPM.");
  const sorted = [...timestampsMs].sort((a, b) => a - b);
  const intervals = sorted.slice(1).map((value, index) => value - sorted[index]);
  const valid = intervals.filter((interval) => interval >= 120 && interval <= 3000);
  if (valid.length === 0) throw new Error("Tap intervals were outside the supported range. Tap steadily between 20 and 500 BPM.");
  const average = valid.reduce((sum, value) => sum + value, 0) / valid.length;
  return {
    bpm: Math.round((60000 / average) * 10) / 10,
    averageIntervalMs: Math.round(average),
    tapCount: sorted.length,
  };
}

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export function frequencyToNote(frequency: number): { note: string; octave: number; cents: number; midi: number } {
  if (!Number.isFinite(frequency) || frequency < 20 || frequency > 8000) {
    throw new Error("Frequency must be between 20 Hz and 8000 Hz.");
  }
  const exactMidi = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(exactMidi);
  const note = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return { note: `${note}${octave}`, octave, cents: Math.round((exactMidi - midi) * 100), midi };
}

export interface InstrumentString {
  label: string;
  frequency: number;
}

export function noteFrequency(note: string): number {
  const match = /^([A-G]#?)(-?\d)$/.exec(note.trim().toUpperCase());
  if (!match) throw new Error("Use a note name such as E2 or A4.");
  const index = NOTE_NAMES.indexOf(match[1]);
  if (index < 0) throw new Error("Use a note name such as E2 or A4.");
  const midi = (Number(match[2]) + 1) * 12 + index;
  return Number((440 * 2 ** ((midi - 69) / 12)).toFixed(2));
}

export const GUITAR_STRINGS: InstrumentString[] = ["E2", "A2", "D3", "G3", "B3", "E4"].map((label) => ({
  label,
  frequency: noteFrequency(label),
}));

export const UKULELE_STRINGS: InstrumentString[] = ["G4", "C4", "E4", "A4"].map((label) => ({
  label,
  frequency: noteFrequency(label),
}));

export const PIANO_KEYS = [
  "C4", "C#4", "D4", "D#4", "E4", "F4", "F#4", "G4", "G#4", "A4", "A#4", "B4",
  "C5", "C#5", "D5", "D#5", "E5", "F5", "F#5", "G5", "G#5", "A5", "A#5", "B5",
];

/* ── Local app helpers ──────────────────────────────────────────────────── */

export function addDaysIso(value: string, days: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error("Invalid date key.");
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days));
  return date.toISOString().slice(0, 10);
}

export function weekDates(referenceIso: string): string[] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(referenceIso);
  if (!match) throw new Error("Invalid reference date.");
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  const monday = new Date(date.getTime() - mondayOffset * 86400000);
  return Array.from({ length: 7 }, (_, index) => new Date(monday.getTime() + index * 86400000).toISOString().slice(0, 10));
}

export function toggleHabitDate(doneDates: string[], dateIso: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) throw new Error("Invalid date key.");
  return doneDates.includes(dateIso)
    ? doneDates.filter((value) => value !== dateIso)
    : [...doneDates, dateIso].sort();
}
