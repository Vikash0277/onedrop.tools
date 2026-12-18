"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Check, Copy, Download, Package } from "lucide-react";
import {
  LoadedImage,
  SquareThumbnail,
  buildIcoBlob,
  downloadBlob,
  formatBytes,
  loadImageFile,
  renderSquareThumbnail,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";

const SIZES = [16, 32, 48, 180, 192, 512];
const ICO_SIZES = [16, 32, 48];

function fileNameForSize(size: number): string {
  if (size === 180) return "apple-touch-icon.png";
  if (size === 192) return "android-chrome-192x192.png";
  if (size === 512) return "android-chrome-512x512.png";
  return `favicon-${size}x${size}.png`;
}

const HTML_SNIPPET = `<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />`;

export function FaviconGenerator() {
  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [thumbnails, setThumbnails] = useState<SquareThumbnail[]>([]);
  const [icoBlob, setIcoBlob] = useState<Blob | null>(null);
  const [fillWhite, setFillWhite] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const generatedUrls = useRef<string[]>([]);

  const revokeGenerated = useCallback(() => {
    generatedUrls.current.forEach((url) => URL.revokeObjectURL(url));
    generatedUrls.current = [];
  }, []);

  useEffect(() => () => revokeGenerated(), [revokeGenerated]);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  const generateSet = useCallback(
    async (loaded: LoadedImage, white: boolean) => {
      setBusy(true);
      setError(null);
      revokeGenerated();

      try {
        const background = white ? "#ffffff" : undefined;
        const results: SquareThumbnail[] = [];

        for (const size of SIZES) {
          const thumb = await renderSquareThumbnail(
            loaded.image,
            size,
            background
          );
          results.push(thumb);
          generatedUrls.current.push(thumb.url);
        }

        const icoImages = results.filter((thumb) =>
          ICO_SIZES.includes(thumb.size)
        );
        const icoBytes = await Promise.all(
          icoImages.map(async (thumb) => ({
            size: thumb.size,
            bytes: new Uint8Array(await thumb.blob.arrayBuffer()),
          }))
        );

        setThumbnails(results);
        setIcoBlob(buildIcoBlob(icoBytes));
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not generate favicons."
        );
        setThumbnails([]);
        setIcoBlob(null);
      } finally {
        setBusy(false);
      }
    },
    [revokeGenerated]
  );

  const acceptFile = useCallback(
    async (files: File[]) => {
      const nextFile = files[0];
      if (!nextFile) return;

      setError(null);
      setCopied(false);

      try {
        const loaded = await loadImageFile(nextFile);
        setSource((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return loaded;
        });
        setFile(nextFile);
        await generateSet(loaded, fillWhite);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load image.");
      }
    },
    [fillWhite, generateSet]
  );

  usePendingInput("favicon-generator", (files) => {
    void acceptFile(files);
  });

  const toggleWhite = () => {
    if (!source) {
      setFillWhite((prev) => !prev);
      return;
    }
    const next = !fillWhite;
    setFillWhite(next);
    void generateSet(source, next);
  };

  const copySnippet = async () => {
    await navigator.clipboard.writeText(HTML_SNIPPET);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const downloadAll = () => {
    thumbnails.forEach((thumb, index) => {
      window.setTimeout(
        () => downloadBlob(thumb.blob, fileNameForSize(thumb.size)),
        index * 250
      );
    });
    if (icoBlob) {
      window.setTimeout(
        () => downloadBlob(icoBlob, "favicon.ico"),
        thumbnails.length * 250
      );
    }
  };

  const clear = () => {
    if (source) URL.revokeObjectURL(source.url);
    revokeGenerated();
    setSource(null);
    setFile(null);
    setThumbnails([]);
    setIcoBlob(null);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <ImageDropzone
        onFiles={(files) => void acceptFile(files)}
        title={source ? "Choose a different logo or image" : "Drop a square logo or image"}
        hint="PNG · JPG · WebP · centered square crop · 16 to 512 px"
        compact={Boolean(source)}
      />

      {error && (
        <p className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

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

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={fillWhite}
                  onChange={toggleWhite}
                  className="h-3.5 w-3.5 accent-[var(--accent-primary)]"
                />
                <span>White background</span>
              </label>
              <button
                type="button"
                onClick={clear}
                className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--danger)]"
              >
                Remove
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={downloadAll}
              disabled={busy || thumbnails.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
            >
              <Package className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download all icons (.ico + PNG)</span>
            </button>

            {icoBlob && (
              <button
                type="button"
                onClick={() => downloadBlob(icoBlob, "favicon.ico")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>favicon.ico · {formatBytes(icoBlob.size)}</span>
              </button>
            )}

            {busy && (
              <span className="text-xs text-[var(--text-secondary)]">
                Generating icon set…
              </span>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {thumbnails.map((thumb) => (
              <figure
                key={thumb.size}
                className="flex flex-col items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="flex h-20 w-full items-center justify-center">
                  <Image
                    src={thumb.url}
                    alt={`${thumb.size} by ${thumb.size} favicon preview`}
                    width={thumb.size}
                    height={thumb.size}
                    sizes="64px"
                    unoptimized
                    className="max-h-16 w-auto rounded"
                  />
                </div>
                <figcaption className="text-center">
                  <div className="font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                    {thumb.size}px
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(thumb.blob, fileNameForSize(thumb.size))
                    }
                    className="text-[10px] font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Download
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                HTML head snippet
              </h3>
              <button
                type="button"
                onClick={() => void copySnippet()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-[var(--success)]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
              <code>{HTML_SNIPPET}</code>
            </pre>
            <p className="mt-2 text-[11px] text-[var(--text-muted)]">
              Place the downloaded files in your site root. The .ico bundles
              16, 32, and 48 px icons in one file.
            </p>
          </div>
        </>
      )}

      {!source && (
        <p className="text-[11px] text-[var(--text-muted)]">
          Images are center-cropped to a square before resizing. Everything is
          generated locally in this tab.
        </p>
      )}
    </div>
  );
}
