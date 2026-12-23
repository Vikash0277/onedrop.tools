"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  Download,
  ImageDown,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  type LoadedImage,
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageFile,
  outputFileName,
  safeBaseName,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* HEIC to PNG                                                          */
/* ------------------------------------------------------------------ */

interface HeicItem {
  id: string;
  file: File;
  status: "pending" | "processing" | "done" | "error";
  blob?: Blob;
  url?: string;
  width?: number;
  height?: number;
  error?: string;
}

export function HeicToPng() {
  const [queue, setQueue] = useState<HeicItem[]>([]);
  const [busy, setBusy] = useState(false);
  const outputUrls = useRef<string[]>([]);

  const revokeOutputs = useCallback(() => {
    outputUrls.current.forEach((url) => URL.revokeObjectURL(url));
    outputUrls.current = [];
  }, []);

  useEffect(() => () => revokeOutputs(), [revokeOutputs]);

  const convertFiles = useCallback(
    async (files: File[]) => {
      if (!files.length) return;
      revokeOutputs();
      setBusy(true);
      const items: HeicItem[] = files.map((file, index) => ({
        id: `${file.name}-${Date.now()}-${index}`,
        file,
        status: "pending",
      }));
      setQueue(items);

      let heic2any: (options: {
        blob: Blob;
        toType?: string;
        quality?: number;
      }) => Promise<Blob | Blob[]>;

      try {
        const mod = await import("heic2any");
        heic2any = mod.default;
      } catch {
        setQueue(
          items.map((item) => ({
            ...item,
            status: "error",
            error: "The HEIC decoder could not be loaded. Refresh and try again.",
          }))
        );
        setBusy(false);
        return;
      }

      for (const item of items) {
        setQueue((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? { ...entry, status: "processing" } : entry
          )
        );
        try {
          const converted = await heic2any({
            blob: item.file,
            toType: "image/png",
          });
          const blob = Array.isArray(converted) ? converted[0] : converted;
          if (!blob) throw new Error("No image was produced.");
          const url = URL.createObjectURL(blob);
          const probe = await new Promise<{ width: number; height: number }>(
            (resolve, reject) => {
              const img = new window.Image();
              img.onload = () =>
                resolve({ width: img.naturalWidth, height: img.naturalHeight });
              img.onerror = () =>
                reject(new Error("Could not preview the converted PNG."));
              img.src = url;
            }
          );
          outputUrls.current.push(url);
          setQueue((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? { ...entry, status: "done", blob, url, ...probe }
                : entry
            )
          );
        } catch (err) {
          setQueue((prev) =>
            prev.map((entry) =>
              entry.id === item.id
                ? {
                    ...entry,
                    status: "error",
                    error:
                      err instanceof Error && err.message
                        ? `Could not decode this HEIC file: ${err.message}`
                        : "Could not decode this HEIC file. Make sure it is a valid HEIC or HEIF photo.",
                  }
                : entry
            )
          );
        }
      }
      setBusy(false);
    },
    [revokeOutputs]
  );

  usePendingInput("heic-to-png", (files) => {
    void convertFiles(files);
  });

  const doneItems = queue.filter((item) => item.status === "done" && item.blob);
  const errorCount = queue.filter((item) => item.status === "error").length;

  const downloadItem = (item: HeicItem) => {
    if (!item.blob) return;
    downloadBlob(item.blob, outputFileName(item.file.name, "image/png"));
  };

  const clear = () => {
    revokeOutputs();
    setQueue([]);
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void convertFiles(files)}
        accept=".heic,.heif,image/heic,image/heif"
        multiple
        title="Drop HEIC or HEIF photos to convert to PNG"
        hint="iPhone HEIC/HEIF in · lossless PNG out · batch supported · decoded in your browser"
        compact={queue.length > 0}
      />

      {queue.length > 0 && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void convertFiles(queue.map((item) => item.file))}
              disabled={busy}
              className={secondaryButton}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Re-convert</span>
            </button>
            <button
              type="button"
              onClick={() => doneItems.forEach(downloadItem)}
              disabled={doneItems.length === 0}
              className={primaryButton}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download all PNGs ({doneItems.length})</span>
            </button>
            <button type="button" onClick={clear} className={secondaryButton}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
            <span className="font-mono text-xs text-[var(--text-secondary)]">
              {doneItems.length}/{queue.length} converted
              {errorCount > 0 ? ` · ${errorCount} failed` : ""}
            </span>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {queue.map((item) => (
              <li
                key={item.id}
                className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <div className="flex h-40 items-center justify-center bg-[var(--bg-card)] p-2">
                  {item.url ? (
                    <Image
                      src={item.url}
                      alt={`Converted PNG preview of ${item.file.name}`}
                      width={item.width ?? 300}
                      height={item.height ?? 300}
                      unoptimized
                      className="max-h-full w-auto rounded object-contain"
                    />
                  ) : (
                    <span className="px-3 text-center font-mono text-xs text-[var(--text-muted)]">
                      {item.status === "error"
                        ? "Conversion failed"
                        : item.status === "processing"
                          ? "Decoding HEIC…"
                          : "Waiting…"}
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3">
                  <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {item.file.name}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    {item.width && item.height
                      ? `${item.width}×${item.height}px · `
                      : ""}
                    {item.blob
                      ? `PNG ${formatBytes(item.blob.size)}`
                      : `HEIC ${formatBytes(item.file.size)}`}
                  </div>
                  {item.status === "error" && item.error && (
                    <div role="alert" className="text-xs text-[var(--danger)]">
                      {item.error}
                    </div>
                  )}
                  {item.status === "done" && item.blob && (
                    <button
                      type="button"
                      onClick={() => downloadItem(item)}
                      className={primaryButton}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Download PNG</span>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared AVIF WASM loaders                                             */
/* ------------------------------------------------------------------ */

interface AvifEncodeOptions {
  quality?: number;
  qualityAlpha?: number;
  denoiseLevel?: number;
  tileColsLog2?: number;
  tileRowsLog2?: number;
  speed?: number;
  subsample?: number;
  chromaDeltaQ?: boolean;
  sharpness?: number;
  tune?: number;
  enableSharpYUV?: boolean;
  bitDepth?: number;
  lossless?: boolean;
}

const DEFAULT_AVIF_OPTIONS: Required<AvifEncodeOptions> = {
  quality: 50,
  qualityAlpha: -1,
  denoiseLevel: 0,
  tileColsLog2: 0,
  tileRowsLog2: 0,
  speed: 6,
  subsample: 1,
  chromaDeltaQ: false,
  sharpness: 0,
  tune: 0,
  enableSharpYUV: false,
  bitDepth: 8,
  lossless: false,
};

interface AvifEncoderModule {
  encode: (
    data: Uint8Array,
    width: number,
    height: number,
    options: Required<AvifEncodeOptions>
  ) => Uint8Array | null;
}

interface AvifDecoderModule {
  decode: (buffer: ArrayBuffer, bitDepth: number) => ImageData | null;
}

type EmscriptenFactory<T> = (opts: {
  noInitialRun: boolean;
  wasmBinary: ArrayBuffer;
}) => Promise<T>;

const runtimeImport = new Function("url", "return import(url)") as <T>(
  url: string
) => Promise<T>;

let encoderModulePromise: Promise<AvifEncoderModule> | null = null;
let decoderModulePromise: Promise<AvifDecoderModule> | null = null;

async function getAvifEncoder() {
  if (!encoderModulePromise) {
    encoderModulePromise = (async () => {
      const [mod, wasmRes] = await Promise.all([
        runtimeImport<{ default: EmscriptenFactory<AvifEncoderModule> }>("/avif/avif_enc.js"),
        fetch("/avif/avif_enc.wasm"),
      ]);
      if (!wasmRes.ok) throw new Error("AVIF encoder file could not be loaded.");
      const wasmBinary = await wasmRes.arrayBuffer();
      return mod.default({ noInitialRun: true, wasmBinary });
    })();
  }
  let emModule: AvifEncoderModule;
  try {
    emModule = await encoderModulePromise;
  } catch (err) {
    encoderModulePromise = null;
    throw err;
  }
  return async (data: ImageData, options: AvifEncodeOptions = {}) => {
    const merged = { ...DEFAULT_AVIF_OPTIONS, ...options };
    const output = emModule.encode(
      new Uint8Array(data.data.buffer),
      data.width,
      data.height,
      merged
    );
    if (!output) throw new Error("Encoding error.");
    return output.slice().buffer;
  };
}

async function decodeAvif(buffer: ArrayBuffer): Promise<ImageData> {
  if (!decoderModulePromise) {
    decoderModulePromise = (async () => {
      const [mod, wasmRes] = await Promise.all([
        runtimeImport<{ default: EmscriptenFactory<AvifDecoderModule> }>("/avif/avif_dec.js"),
        fetch("/avif/avif_dec.wasm"),
      ]);
      if (!wasmRes.ok) throw new Error("AVIF decoder file could not be loaded.");
      const wasmBinary = await wasmRes.arrayBuffer();
      return mod.default({ noInitialRun: true, wasmBinary });
    })();
  }
  let emModule: AvifDecoderModule;
  try {
    emModule = await decoderModulePromise;
  } catch (err) {
    decoderModulePromise = null;
    throw err;
  }
  const decoded = emModule.decode(buffer, 8);
  if (!decoded) throw new Error("The AVIF image could not be decoded.");
  return decoded;
}

/* ------------------------------------------------------------------ */
/* AVIF to JPG                                                          */
/* ------------------------------------------------------------------ */

interface DecodedSource {
  file: File;
  width: number;
  height: number;
  imageData: ImageData;
}

export function AvifToJpg() {
  const [source, setSource] = useState<DecodedSource | null>(null);
  const [quality, setQuality] = useState(0.9);
  const [busy, setBusy] = useState(false);
  const [decoding, setDecoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; size: number } | null>(null);
  const [done, setDone] = useState(false);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  const revokeResult = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  }, []);

  useEffect(() => () => revokeResult(), [revokeResult]);

  const acceptFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      setError(null);
      setSource(null);
      setResult(null);
      setDone(false);
      revokeResult();
      if (!/\.avif$/i.test(file.name) && file.type !== "image/avif") {
        setError("Choose an AVIF image (.avif).");
        return;
      }
      setDecoding(true);
      try {
        const buffer = await file.arrayBuffer();
        const imageData = await decodeAvif(buffer);
        setSource({
          file,
          width: imageData.width,
          height: imageData.height,
          imageData,
        });
      } catch (err) {
        setError(
          err instanceof Error && err.message
            ? `Could not decode this AVIF file: ${err.message}`
            : "Could not decode this AVIF file. Make sure it is a valid AVIF image."
        );
      } finally {
        setDecoding(false);
      }
    },
    [revokeResult]
  );

  usePendingInput("avif-to-jpg", (files) => {
    void acceptFiles(files);
  });

  useEffect(() => {
    if (!source || !previewRef.current) return;
    const canvas = previewRef.current;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(source.imageData, 0, 0);
  }, [source]);

  const run = async () => {
    if (!source || !previewRef.current) return;
    setBusy(true);
    setError(null);
    setDone(false);
    revokeResult();
    setResult(null);
    try {
      const out = document.createElement("canvas");
      out.width = source.width;
      out.height = source.height;
      const ctx = out.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(previewRef.current, 0, 0);
      const blob = await canvasToBlob(out, "image/jpeg", quality);
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ blob, url, size: blob.size });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert this AVIF file to JPG.");
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setSource(null);
    setResult(null);
    setError(null);
    setDone(false);
    revokeResult();
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept=".avif,image/avif"
        title="Drop an AVIF image to convert to JPG"
        hint="AVIF in · JPG out · decoded with a self-hosted WebAssembly codec"
        compact={Boolean(source) || decoding}
      />
      {error && <ErrorAlert message={error} />}
      {decoding && (
        <div className="font-mono text-xs text-[var(--text-secondary)]" role="status">
          Decoding AVIF in your browser…
        </div>
      )}
      {source && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {source.file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(source.file.size)} · AVIF
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="avif-jpg-quality" className={labelClass}>
                JPG quality ({Math.round(quality * 100)}%)
              </label>
              <input
                id="avif-jpg-quality"
                type="range"
                min={0.4}
                max={1}
                step={0.05}
                value={quality}
                onChange={(event) => {
                  setQuality(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
          </div>
          <div className="flex items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <canvas
              ref={previewRef}
              aria-label="Decoded AVIF image preview"
              className="max-h-[360px] max-w-full rounded-lg"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={primaryButton}
            >
              <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Converting…" : "Convert to JPG"}</span>
            </button>
            {result && source && (
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, outputFileName(source.file.name, "image/jpeg"))}
                className={primaryButton}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download JPG · {formatBytes(result.size)}</span>
              </button>
            )}
            {done && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Check className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>JPG created</span>
              </span>
            )}
          </div>
          {result && (
            <div className={cardClass}>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                JPG result preview
              </div>
              <div className="flex h-48 items-center justify-center rounded-xl bg-[var(--bg-card)] p-2">
                <Image
                  src={result.url}
                  alt={`Converted JPG preview of ${source.file.name}`}
                  width={source.width}
                  height={source.height}
                  unoptimized
                  className="max-h-full w-auto rounded object-contain"
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* JPG to AVIF                                                          */
/* ------------------------------------------------------------------ */

export function JpgToAvif() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [quality, setQuality] = useState(60);
  const [speed, setSpeed] = useState(6);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; size: number; width: number; height: number } | null>(null);
  const [done, setDone] = useState(false);
  const sourceCanvasRef = useRef<HTMLCanvasElement>(null);
  const resultUrlRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const revokeResult = useCallback(() => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
  }, []);

  useEffect(() => () => revokeResult(), [revokeResult]);

  const acceptFiles = useCallback(
    async (files: File[]) => {
      const next = files[0];
      if (!next) return;
      setError(null);
      setResult(null);
      setDone(false);
      revokeResult();
      if (
        !/\.(jpe?g|png|webp)$/i.test(next.name) &&
        !["image/jpeg", "image/png", "image/webp"].includes(next.type)
      ) {
        setError("Choose a JPG, PNG or WebP image to convert to AVIF.");
        return;
      }
      try {
        const loaded = await loadImageFile(next);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load this image.");
      }
    },
    [revokeResult]
  );

  usePendingInput("jpg-to-avif", (files) => {
    void acceptFiles(files);
  });

  useEffect(() => {
    if (!source || !sourceCanvasRef.current) return;
    const canvas = sourceCanvasRef.current;
    canvas.width = source.width;
    canvas.height = source.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source.image, 0, 0, canvas.width, canvas.height);
  }, [source]);

  const run = async () => {
    if (!source || !file || !sourceCanvasRef.current) return;
    setBusy(true);
    setError(null);
    setDone(false);
    revokeResult();
    setResult(null);
    try {
      const canvas = sourceCanvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const encode = await getAvifEncoder();
      const buffer = await encode(imageData, { quality, speed });
      const blob = new Blob([buffer], { type: "image/avif" });
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ blob, url, size: blob.size, width: source.width, height: source.height });
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? `Could not encode this AVIF file: ${err.message}`
          : "Could not encode this AVIF file."
      );
    } finally {
      setBusy(false);
    }
  };

  const clear = () => {
    setSource((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
    setFile(null);
    setResult(null);
    setError(null);
    setDone(false);
    revokeResult();
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFiles(files)}
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        title="Drop a JPG image to convert to AVIF"
        hint="JPG, PNG or WebP in · smaller AVIF out · encoded locally with WebAssembly"
        compact={Boolean(source)}
      />
      {error && <ErrorAlert message={error} />}
      {source && file && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-[var(--text-primary)]">
                {file.name}
              </div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                {source.width}×{source.height}px · {formatBytes(file.size)}
              </div>
            </div>
            <button type="button" onClick={clear} className={secondaryButton}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start over</span>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="avif-quality" className={labelClass}>
                AVIF quality ({quality})
              </label>
              <input
                id="avif-quality"
                type="range"
                min={10}
                max={100}
                step={5}
                value={quality}
                onChange={(event) => {
                  setQuality(Number(event.target.value));
                  setDone(false);
                }}
                className="mt-3 w-full accent-[var(--accent-primary)]"
              />
            </div>
            <div>
              <label htmlFor="avif-speed" className={labelClass}>
                Encoder speed (lower = smaller files)
              </label>
              <select
                id="avif-speed"
                value={speed}
                onChange={(event) => {
                  setSpeed(Number(event.target.value));
                  setDone(false);
                }}
                className={`${selectClass} mt-1`}
              >
                <option value={0}>0 · slowest, best compression</option>
                <option value={4}>4 · slower</option>
                <option value={6}>6 · balanced</option>
                <option value={8}>8 · faster</option>
                <option value={10}>10 · fastest</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                Original image
              </div>
              <div className="flex h-64 items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <canvas
                  ref={sourceCanvasRef}
                  aria-label="Original image preview before AVIF encoding"
                  className="max-h-full max-w-full rounded-lg"
                />
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
                AVIF result
              </div>
              <div className="flex h-64 items-center justify-center overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                {result ? (
                  <Image
                    src={result.url}
                    alt={`Converted AVIF preview of ${file.name}`}
                    width={result.width}
                    height={result.height}
                    unoptimized
                    className="max-h-full w-auto rounded object-contain"
                  />
                ) : (
                  <span className="px-3 text-center text-xs text-[var(--text-muted)]">
                    Choose settings and convert to preview the AVIF file.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void run()}
              disabled={busy}
              className={primaryButton}
            >
              <ImageDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Encoding AVIF…" : "Convert to AVIF"}</span>
            </button>
            {result && file && (
              <button
                type="button"
                onClick={() => downloadBlob(result.blob, `${safeBaseName(file.name)}.avif`)}
                className={primaryButton}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download AVIF · {formatBytes(result.size)}</span>
              </button>
            )}
            {done && result && file && (
              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {formatBytes(file.size)} → {formatBytes(result.size)}
                {result.size < file.size
                  ? ` · ${Math.round((1 - result.size / file.size) * 100)}% smaller`
                  : ""}
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
