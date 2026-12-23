"use client";

import { useRef, useState } from "react";
import { Download, Film, Music, Play, Trash2 } from "lucide-react";
import { formatBytes, safeBaseName } from "@/lib/image";
import {
  MEDIA_TOOL_CONFIGS,
  buildFfmpegArgs,
  type MediaToolId,
} from "@/lib/engines/ffmpegTools";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function FfmpegMediaStudio({ toolId }: { toolId: MediaToolId }) {
  const cfg = MEDIA_TOOL_CONFIGS[toolId];
  const [file, setFile] = useState<File | null>(null);
  const [crf, setCrf] = useState(28);
  const [audioBitrate, setAudioBitrate] = useState(128);
  const [startTime, setStartTime] = useState("00:00:00");
  const [endTime, setEndTime] = useState("00:00:10");
  const [gifFps, setGifFps] = useState(12);
  const [gifWidth, setGifWidth] = useState(480);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (incoming: File | null) => {
    setError(null);
    if (outputUrl) URL.revokeObjectURL(outputUrl);
    setOutputUrl(null);
    setOutputSize(0);
    setProgress(0);
    setFile(incoming);
  };

  const runJob = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setProgress(0);
    setStatus("Loading FFmpeg WebAssembly (~31 MB on first run)…");
    try {
      const [{ FFmpeg }, { fetchFile }] = await Promise.all([
        import("@ffmpeg/ffmpeg"),
        import("@ffmpeg/util"),
      ]);
      const ffmpeg = new FFmpeg();
      ffmpeg.on("progress", ({ progress: p }) => {
        setProgress(Math.max(0, Math.min(100, Math.round(p * 100))));
      });

      await ffmpeg.load();
      setStatus("Processing media locally in your browser…");

      const ext = file.name.split(".").pop() || "dat";
      const inName = `input.${ext}`;
      const outName = `output.${cfg.outputExt}`;
      const args = buildFfmpegArgs(toolId, inName, outName, {
        crf,
        audioBitrateKbps: audioBitrate,
        startTime: cfg.supportsTrim ? startTime : undefined,
        endTime: cfg.supportsTrim ? endTime : undefined,
        gifFps,
        gifWidth,
      });

      await ffmpeg.writeFile(inName, await fetchFile(file));
      await ffmpeg.exec(args);
      const data = await ffmpeg.readFile(outName);
      const bytes =
        data instanceof Uint8Array
          ? new Uint8Array(data)
          : new TextEncoder().encode(String(data));
      const blob = new Blob([bytes], { type: cfg.outputMime });

      if (outputUrl) URL.revokeObjectURL(outputUrl);
      setOutputUrl(URL.createObjectURL(blob));
      setOutputSize(blob.size);
      setProgress(100);
      setStatus("");
      ffmpeg.terminate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Media processing failed.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
        WASM Notice: FFmpeg WebAssembly (~31 MB) is lazy-loaded only when you click {cfg.actionLabel}. Your video and audio files never leave your device.
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFile(e.dataTransfer.files[0] ?? null);
        }}
        className={`${cardClass} flex flex-col items-center justify-center gap-2 border-dashed py-8 text-center`}
      >
        {cfg.previewKind === "audio" ? (
          <Music className="size-6 text-[var(--accent-primary)]" aria-hidden="true" />
        ) : (
          <Film className="size-6 text-[var(--accent-primary)]" aria-hidden="true" />
        )}
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {file ? `${file.name} (${formatBytes(file.size)})` : cfg.inputLabel}
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept={cfg.accept}
          onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          className="hidden"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={secondaryButton}
          >
            Choose file
          </button>
          {file && (
            <button
              type="button"
              onClick={() => handleFile(null)}
              className={secondaryButton}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {(cfg.supportsVideoQuality || cfg.supportsAudioBitrate || cfg.supportsTrim || cfg.supportsGifFps) && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cfg.supportsVideoQuality && (
            <div className="space-y-1.5">
              <label htmlFor="ff-crf" className={labelClass}>
                Compression (CRF {crf} — lower is sharper)
              </label>
              <input
                id="ff-crf"
                type="range"
                min={20}
                max={36}
                value={crf}
                onChange={(e) => setCrf(Number(e.target.value))}
                className="w-full accent-[var(--accent-primary)]"
              />
            </div>
          )}
          {cfg.supportsAudioBitrate && (
            <div className="space-y-1.5">
              <label htmlFor="ff-abr" className={labelClass}>
                Audio bitrate
              </label>
              <select
                id="ff-abr"
                value={audioBitrate}
                onChange={(e) => setAudioBitrate(Number(e.target.value))}
                className={selectClass}
              >
                <option value={96}>96 kbps (Compact)</option>
                <option value={128}>128 kbps (Standard)</option>
                <option value={192}>192 kbps (High)</option>
                <option value={320}>320 kbps (Max)</option>
              </select>
            </div>
          )}
          {cfg.supportsTrim && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="ff-start" className={labelClass}>
                  Start time (HH:MM:SS or sec)
                </label>
                <input
                  id="ff-start"
                  type="text"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ff-end" className={labelClass}>
                  End time (HH:MM:SS or sec)
                </label>
                <input
                  id="ff-end"
                  type="text"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className={inputClass}
                />
              </div>
            </>
          )}
          {cfg.supportsGifFps && (
            <>
              <div className="space-y-1.5">
                <label htmlFor="ff-fps" className={labelClass}>
                  GIF FPS: {gifFps}
                </label>
                <input
                  id="ff-fps"
                  type="range"
                  min={5}
                  max={24}
                  value={gifFps}
                  onChange={(e) => setGifFps(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ff-w" className={labelClass}>
                  GIF width (px)
                </label>
                <input
                  id="ff-w"
                  type="number"
                  min={160}
                  max={720}
                  value={gifWidth}
                  onChange={(e) => setGifWidth(Number(e.target.value) || 480)}
                  className={inputClass}
                />
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void runJob()}
          disabled={!file || busy}
          className={primaryButton}
        >
          <Play className="size-3.5" aria-hidden="true" />
          {busy ? `Processing ${progress}%…` : cfg.actionLabel}
        </button>
        {status && <span className="text-xs text-[var(--text-secondary)]">{status}</span>}
      </div>

      {outputUrl && file && (
        <div className={`${cardClass} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelClass}>
              Output ready ({formatBytes(outputSize)})
            </span>
            <a
              href={outputUrl}
              download={`${safeBaseName(file.name)}.${cfg.outputExt}`}
              className={primaryButton}
            >
              <Download className="size-3.5" aria-hidden="true" />
              Download .{cfg.outputExt.toUpperCase()}
            </a>
          </div>
          {cfg.previewKind === "video" && (
            <video controls src={outputUrl} className="max-h-80 w-full rounded-xl" />
          )}
          {cfg.previewKind === "audio" && (
            <audio controls src={outputUrl} className="w-full" />
          )}
          {cfg.previewKind === "image" && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={outputUrl} alt="Converted GIF preview" className="max-h-80 rounded-xl" />
          )}
        </div>
      )}
    </div>
  );
}

export function CompressVideo() { return <FfmpegMediaStudio toolId="compress-video" />; }
export function TrimVideo() { return <FfmpegMediaStudio toolId="trim-video" />; }
export function VideoToMp3() { return <FfmpegMediaStudio toolId="video-to-mp3" />; }
export function VideoToGif() { return <FfmpegMediaStudio toolId="video-to-gif" />; }
export function GifToMp4() { return <FfmpegMediaStudio toolId="gif-to-mp4" />; }
export function Mp4ToWebm() { return <FfmpegMediaStudio toolId="mp4-to-webm" />; }
export function MuteVideo() { return <FfmpegMediaStudio toolId="mute-video" />; }
export function CompressAudio() { return <FfmpegMediaStudio toolId="compress-audio" />; }
export function TrimAudio() { return <FfmpegMediaStudio toolId="trim-audio" />; }
export function Mp3ToWav() { return <FfmpegMediaStudio toolId="mp3-to-wav" />; }
export function WavToMp3() { return <FfmpegMediaStudio toolId="wav-to-mp3" />; }
