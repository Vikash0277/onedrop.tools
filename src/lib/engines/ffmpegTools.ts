export type MediaToolId =
  | "compress-video"
  | "trim-video"
  | "video-to-mp3"
  | "video-to-gif"
  | "gif-to-mp4"
  | "mp4-to-webm"
  | "mute-video"
  | "compress-audio"
  | "trim-audio"
  | "mp3-to-wav"
  | "wav-to-mp3";

export interface MediaToolConfig {
  id: MediaToolId;
  accept: string;
  inputLabel: string;
  actionLabel: string;
  outputExt: string;
  outputMime: string;
  previewKind: "video" | "audio" | "image";
  supportsTrim?: boolean;
  supportsVideoQuality?: boolean;
  supportsAudioBitrate?: boolean;
  supportsGifFps?: boolean;
}

export const MEDIA_TOOL_CONFIGS: Record<MediaToolId, MediaToolConfig> = {
  "compress-video": {
    id: "compress-video",
    accept: "video/*,.mp4,.mov,.webm,.mkv,.avi",
    inputLabel: "Drop a video file to compress",
    actionLabel: "Compress Video",
    outputExt: "mp4",
    outputMime: "video/mp4",
    previewKind: "video",
    supportsVideoQuality: true,
  },
  "trim-video": {
    id: "trim-video",
    accept: "video/*,.mp4,.mov,.webm,.mkv",
    inputLabel: "Drop a video file to trim",
    actionLabel: "Trim Video",
    outputExt: "mp4",
    outputMime: "video/mp4",
    previewKind: "video",
    supportsTrim: true,
  },
  "video-to-mp3": {
    id: "video-to-mp3",
    accept: "video/*,.mp4,.mov,.webm,.mkv,.avi",
    inputLabel: "Drop a video file to extract MP3 audio",
    actionLabel: "Extract MP3",
    outputExt: "mp3",
    outputMime: "audio/mpeg",
    previewKind: "audio",
    supportsAudioBitrate: true,
  },
  "video-to-gif": {
    id: "video-to-gif",
    accept: "video/*,.mp4,.mov,.webm,.mkv",
    inputLabel: "Drop a short video to convert to GIF",
    actionLabel: "Convert to GIF",
    outputExt: "gif",
    outputMime: "image/gif",
    previewKind: "image",
    supportsTrim: true,
    supportsGifFps: true,
  },
  "gif-to-mp4": {
    id: "gif-to-mp4",
    accept: "image/gif,.gif",
    inputLabel: "Drop an animated GIF to convert to MP4",
    actionLabel: "Convert to MP4",
    outputExt: "mp4",
    outputMime: "video/mp4",
    previewKind: "video",
  },
  "mp4-to-webm": {
    id: "mp4-to-webm",
    accept: "video/mp4,video/*,.mp4,.mov",
    inputLabel: "Drop an MP4 video to convert to WebM",
    actionLabel: "Convert to WebM",
    outputExt: "webm",
    outputMime: "video/webm",
    previewKind: "video",
    supportsVideoQuality: true,
  },
  "mute-video": {
    id: "mute-video",
    accept: "video/*,.mp4,.mov,.webm,.mkv",
    inputLabel: "Drop a video file to remove its audio track",
    actionLabel: "Mute Video",
    outputExt: "mp4",
    outputMime: "video/mp4",
    previewKind: "video",
  },
  "compress-audio": {
    id: "compress-audio",
    accept: "audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac",
    inputLabel: "Drop an audio file to compress",
    actionLabel: "Compress Audio",
    outputExt: "mp3",
    outputMime: "audio/mpeg",
    previewKind: "audio",
    supportsAudioBitrate: true,
  },
  "trim-audio": {
    id: "trim-audio",
    accept: "audio/*,.mp3,.wav,.m4a,.ogg,.aac",
    inputLabel: "Drop an audio file to trim",
    actionLabel: "Trim Audio",
    outputExt: "mp3",
    outputMime: "audio/mpeg",
    previewKind: "audio",
    supportsTrim: true,
  },
  "mp3-to-wav": {
    id: "mp3-to-wav",
    accept: "audio/mpeg,.mp3",
    inputLabel: "Drop an MP3 file to convert to WAV",
    actionLabel: "Convert to WAV",
    outputExt: "wav",
    outputMime: "audio/wav",
    previewKind: "audio",
  },
  "wav-to-mp3": {
    id: "wav-to-mp3",
    accept: "audio/wav,audio/x-wav,.wav",
    inputLabel: "Drop a WAV file to convert to MP3",
    actionLabel: "Convert to MP3",
    outputExt: "mp3",
    outputMime: "audio/mpeg",
    previewKind: "audio",
    supportsAudioBitrate: true,
  },
};

export function parseTimestampSeconds(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Enter a start or end time.");
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  const parts = trimmed.split(":").map(Number);
  if (parts.some((n) => !Number.isFinite(n) || n < 0) || parts.length < 2 || parts.length > 3) {
    throw new Error("Use seconds (e.g. 12) or HH:MM:SS (e.g. 00:00:12).");
  }
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

export interface FfmpegJobOptions {
  crf?: number;
  audioBitrateKbps?: number;
  startTime?: string;
  endTime?: string;
  gifFps?: number;
  gifWidth?: number;
}

export function buildFfmpegArgs(
  toolId: MediaToolId,
  inputName: string,
  outputName: string,
  options: FfmpegJobOptions = {}
): string[] {
  const crf = Math.max(18, Math.min(38, Math.round(options.crf ?? 28)));
  const bitrate = `${Math.max(64, Math.min(320, Math.round(options.audioBitrateKbps ?? 128)))}k`;

  const trimArgs: string[] = [];
  if (options.startTime || options.endTime) {
    const startSec = options.startTime ? parseTimestampSeconds(options.startTime) : 0;
    const endSec = options.endTime ? parseTimestampSeconds(options.endTime) : undefined;
    if (endSec !== undefined && endSec <= startSec) {
      throw new Error("End time must be greater than start time.");
    }
    if (startSec > 0) trimArgs.push("-ss", String(startSec));
    if (endSec !== undefined) trimArgs.push("-to", String(endSec));
  }

  switch (toolId) {
    case "compress-video":
      return [
        "-i", inputName,
        "-vcodec", "libx264",
        "-crf", String(crf),
        "-preset", "veryfast",
        "-acodec", "aac",
        "-b:a", "128k",
        outputName,
      ];
    case "trim-video":
      return [
        ...trimArgs,
        "-i", inputName,
        "-c", "copy",
        outputName,
      ];
    case "video-to-mp3":
      return [
        "-i", inputName,
        "-vn",
        "-acodec", "libmp3lame",
        "-b:a", bitrate,
        outputName,
      ];
    case "video-to-gif": {
      const fps = Math.max(5, Math.min(24, Math.round(options.gifFps ?? 12)));
      const width = Math.max(160, Math.min(720, Math.round(options.gifWidth ?? 480)));
      return [
        ...trimArgs,
        "-i", inputName,
        "-vf", `fps=${fps},scale=${width}:-1:flags=lanczos`,
        outputName,
      ];
    }
    case "gif-to-mp4":
      return [
        "-i", inputName,
        "-movflags", "faststart",
        "-pix_fmt", "yuv420p",
        "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2",
        outputName,
      ];
    case "mp4-to-webm":
      return [
        "-i", inputName,
        "-c:v", "libvpx",
        "-crf", String(crf),
        "-b:v", "1M",
        "-c:a", "libvorbis",
        outputName,
      ];
    case "mute-video":
      return [
        "-i", inputName,
        "-c:v", "copy",
        "-an",
        outputName,
      ];
    case "compress-audio":
      return [
        "-i", inputName,
        "-acodec", "libmp3lame",
        "-b:a", bitrate,
        outputName,
      ];
    case "trim-audio":
      return [
        ...trimArgs,
        "-i", inputName,
        "-acodec", "libmp3lame",
        "-b:a", bitrate,
        outputName,
      ];
    case "mp3-to-wav":
      return [
        "-i", inputName,
        "-acodec", "pcm_s16le",
        outputName,
      ];
    case "wav-to-mp3":
      return [
        "-i", inputName,
        "-acodec", "libmp3lame",
        "-b:a", bitrate,
        outputName,
      ];
  }
}
