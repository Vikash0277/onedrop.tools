"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Mic, Square } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import { canvasToBlob, downloadBlob, loadImageFile, safeBaseName } from "@/lib/image";
import {
  APP_ICON_SIZES,
  CLOTHING_SIZE_CHARTS,
  buildHtaccess,
  matrixAdd,
  matrixDeterminant,
  matrixInverse,
  matrixMultiply,
  matrixSubtract,
  matrixTranspose,
  type Matrix,
} from "@/lib/engines/phase3Batch1";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-44 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function ImageUpscaler() {
  const [file, setFile] = useState<File | null>(null);
  const [scale, setScale] = useState<2 | 3 | 4>(2);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [dims, setDims] = useState("");
  const [error, setError] = useState<string | null>(null);

  const upscale = async (incoming: File[], factor: 2 | 3 | 4 = scale) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setError(null);
    try {
      const loaded = await loadImageFile(f);
      const w = Math.min(4096, loaded.width * factor);
      const h = Math.min(4096, loaded.height * factor);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D unavailable.");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(loaded.image, 0, 0, w, h);
      const blob = await canvasToBlob(canvas, "image/png");
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setOutBlob(blob);
      setPreviewUrl(URL.createObjectURL(blob));
      setDims(`${loaded.width}×${loaded.height} → ${w}×${h}`);
      URL.revokeObjectURL(loaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upscale image.");
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => void upscale(f, scale)}
        accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
        title={file ? `Selected: ${file.name}` : "Drop an image to upscale 2×, 3× or 4×"}
        hint="High-quality bicubic canvas resampling locally (capped at 4096px)"
        compact={Boolean(file)}
      />
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {([2, 3, 4] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setScale(s);
              if (file) void upscale([file], s);
            }}
            className={scale === s ? primaryButton : secondaryButton}
          >
            {s}× Upscale
          </button>
        ))}
        {dims && <span className="font-mono text-xs text-[var(--text-muted)]">{dims}</span>}
        {outBlob && file && (
          <button
            type="button"
            onClick={() => downloadBlob(outBlob, `${safeBaseName(file.name)}-${scale}x.png`)}
            className={`${primaryButton} ml-auto`}
          >
            <Download className="size-3.5" aria-hidden="true" />
            Download PNG
          </button>
        )}
      </div>
      {previewUrl && (
        <div className={cardClass}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={previewUrl} alt="Upscaled preview" className="max-h-80 rounded-lg" />
        </div>
      )}
    </div>
  );
}

interface SpeechRecLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function SpeechToText() {
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("en-US");
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecLike | null>(null);

  useEffect(() => () => recRef.current?.stop(), []);

  const start = () => {
    setError(null);
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("Web Speech Recognition is not supported in this browser (try Chrome or Edge).");
      return;
    }
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = lang;
    rec.onresult = (event) => {
      let next = "";
      for (let i = 0; i < event.results.length; i += 1) {
        next += event.results[i][0].transcript + (event.results[i].isFinal ? " " : "");
      }
      setTranscript(next.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  };

  const stop = () => {
    recRef.current?.stop();
    setListening(false);
  };

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {!listening ? (
          <button type="button" onClick={start} className={primaryButton}>
            <Mic className="size-3.5" aria-hidden="true" />
            Start dictation
          </button>
        ) : (
          <button type="button" onClick={stop} className={secondaryButton}>
            <Square className="size-3.5" aria-hidden="true" />
            Stop dictation
          </button>
        )}
        <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language" className={`${selectClass} w-44`}>
          <option value="en-US">English (US)</option>
          <option value="en-IN">English (India)</option>
          <option value="en-GB">English (UK)</option>
          <option value="hi-IN">Hindi</option>
        </select>
        <div className="ml-auto">
          <ResultActions value={transcript} fileName="transcript.txt" mimeType="text/plain" />
        </div>
      </div>
      <textarea
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        placeholder="Click Start dictation and speak into your microphone…"
        className={textareaClass}
        aria-label="Dictated transcript"
      />
    </div>
  );
}

export function HtaccessGenerator() {
  const [domain, setDomain] = useState("tooldrop.online");
  const [forceHttps, setForceHttps] = useState(true);
  const [wwwRedirect, setWwwRedirect] = useState<"none" | "to-non-www" | "to-www">("to-non-www");
  const [enableGzip, setEnableGzip] = useState(true);
  const [browserCaching, setBrowserCaching] = useState(true);
  const [disableDirectoryListing, setDisableDirectoryListing] = useState(true);
  const [custom404Path, setCustom404Path] = useState("/404.html");

  const output = useMemo(
    () =>
      buildHtaccess({
        domain,
        forceHttps,
        wwwRedirect,
        enableGzip,
        browserCaching,
        disableDirectoryListing,
        custom404Path,
      }),
    [domain, forceHttps, wwwRedirect, enableGzip, browserCaching, disableDirectoryListing, custom404Path]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><label htmlFor="ht-dom" className={labelClass}>Domain</label><input id="ht-dom" type="text" value={domain} onChange={(e) => setDomain(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5">
          <label htmlFor="ht-www" className={labelClass}>WWW canonicalization</label>
          <select id="ht-www" value={wwwRedirect} onChange={(e) => setWwwRedirect(e.target.value as "none" | "to-non-www" | "to-www")} className={selectClass}>
            <option value="to-non-www">Redirect www → non-www</option>
            <option value="to-www">Redirect non-www → www</option>
            <option value="none">No www redirect</option>
          </select>
        </div>
        <div className="space-y-1.5"><label htmlFor="ht-404" className={labelClass}>Custom 404 path</label><input id="ht-404" type="text" value={custom404Path} onChange={(e) => setCustom404Path(e.target.value)} className={`${inputClass} font-mono`} /></div>
      </div>

      <div className="flex flex-wrap gap-4">
        {[
          ["Force HTTPS (301)", forceHttps, setForceHttps],
          ["Enable GZIP compression", enableGzip, setEnableGzip],
          ["Browser asset caching", browserCaching, setBrowserCaching],
          ["Disable directory listing", disableDirectoryListing, setDisableDirectoryListing],
        ].map(([label, checked, setter]) => (
          <label key={String(label)} className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
            <input type="checkbox" checked={Boolean(checked)} onChange={(e) => (setter as (v: boolean) => void)(e.target.checked)} />
            <span>{String(label)}</span>
          </label>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className={labelClass}>Generated .htaccess</span>
          <ResultActions value={output} fileName=".htaccess" mimeType="text/plain" />
        </div>
        <textarea readOnly value={output} className={`${textareaClass} font-mono text-sm`} aria-label="Generated .htaccess" />
      </div>
    </div>
  );
}

export function ClothingSizeConverter() {
  const [chart, setChart] = useState<"men-tops" | "women-tops">("men-tops");
  const rows = CLOTHING_SIZE_CHARTS[chart];

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button type="button" onClick={() => setChart("men-tops")} className={chart === "men-tops" ? primaryButton : secondaryButton}>
          Men&apos;s Tops & Shirts
        </button>
        <button type="button" onClick={() => setChart("women-tops")} className={chart === "women-tops" ? primaryButton : secondaryButton}>
          Women&apos;s Tops & Dresses
        </button>
      </div>
      <div className={`${cardClass} overflow-x-auto`}>
        <table className="w-full text-left font-mono text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <th className="py-2 pr-4">Intl</th>
              <th className="py-2 pr-4">US</th>
              <th className="py-2 pr-4">UK</th>
              <th className="py-2 pr-4">EU</th>
              <th className="py-2 pr-4">India</th>
              <th className="py-2">Chest (in)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.intl} className="border-b border-[var(--border-subtle)] last:border-none">
                <td className="py-2 pr-4 font-bold text-[var(--accent-primary)]">{r.intl}</td>
                <td className="py-2 pr-4 text-[var(--text-primary)]">{r.us}</td>
                <td className="py-2 pr-4 text-[var(--text-primary)]">{r.uk}</td>
                <td className="py-2 pr-4 text-[var(--text-primary)]">{r.eu}</td>
                <td className="py-2 pr-4 text-[var(--text-primary)]">{r.india}</td>
                <td className="py-2 text-[var(--text-secondary)]">{r.chestIn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const makeMatrix = (n: 2 | 3, fill: number): Matrix =>
  Array.from({ length: n }, () => Array.from({ length: n }, () => fill));

export function MatrixCalculator() {
  const [size, setSize] = useState<2 | 3>(2);
  const [a, setA] = useState<Matrix>([[4, 7], [2, 6]]);
  const [b, setB] = useState<Matrix>([[1, 2], [3, 4]]);
  const [op, setOp] = useState<"add" | "sub" | "mul" | "detA" | "transA" | "invA">("add");

  const changeSize = (next: 2 | 3) => {
    setSize(next);
    setA(makeMatrix(next, 1));
    setB(makeMatrix(next, 1));
  };

  const { resMatrix, scalar, error } = useMemo(() => {
    try {
      if (op === "add") return { resMatrix: matrixAdd(a, b), scalar: null, error: null };
      if (op === "sub") return { resMatrix: matrixSubtract(a, b), scalar: null, error: null };
      if (op === "mul") return { resMatrix: matrixMultiply(a, b), scalar: null, error: null };
      if (op === "transA") return { resMatrix: matrixTranspose(a), scalar: null, error: null };
      if (op === "invA") return { resMatrix: matrixInverse(a), scalar: null, error: null };
      return { resMatrix: null, scalar: matrixDeterminant(a), error: null };
    } catch (err) {
      return { resMatrix: null, scalar: null, error: err instanceof Error ? err.message : "Invalid matrix." };
    }
  }, [a, b, op]);

  const updateCell = (which: "A" | "B", r: number, c: number, val: number) => {
    const updater = (prev: Matrix) =>
      prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? val : v)));
    if (which === "A") setA(updater);
    else setB(updater);
  };

  return (
    <div className="space-y-4">
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => changeSize(2)} className={size === 2 ? primaryButton : secondaryButton}>2 × 2</button>
        <button type="button" onClick={() => changeSize(3)} className={size === 3 ? primaryButton : secondaryButton}>3 × 3</button>
        <select value={op} onChange={(e) => setOp(e.target.value as typeof op)} aria-label="Matrix operation" className={`${selectClass} w-52`}>
          <option value="add">A + B</option>
          <option value="sub">A - B</option>
          <option value="mul">A × B</option>
          <option value="detA">Determinant det(A)</option>
          <option value="transA">Transpose Aᵀ</option>
          <option value="invA">Inverse A⁻¹</option>
        </select>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[
          ["Matrix A", "A", a],
          ["Matrix B", "B", b],
        ].map(([title, key, mat]) => (
          <div key={String(key)} className={`${cardClass} space-y-2`}>
            <p className={labelClass}>{String(title)}</p>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
              {(mat as Matrix).map((row, r) =>
                row.map((val, c) => (
                  <input
                    key={`${r}-${c}`}
                    type="number"
                    value={val}
                    aria-label={`${title} row ${r + 1} col ${c + 1}`}
                    onChange={(e) => updateCell(key as "A" | "B", r, c, Number(e.target.value) || 0)}
                    className={`${inputClass} text-center font-mono`}
                  />
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      <div className={cardClass}>
        <p className={labelClass}>Result</p>
        {scalar !== null && (
          <p className="mt-2 font-mono text-2xl font-semibold text-[var(--accent-primary)]">
            det(A) = {scalar}
          </p>
        )}
        {resMatrix && (
          <div className="mt-2 grid max-w-sm gap-2" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
            {resMatrix.flat().map((v, idx) => (
              <div key={idx} className="rounded-lg border border-[var(--border-subtle)] py-2 text-center font-mono text-sm font-semibold text-[var(--text-primary)]">
                {v}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AppIconGenerator() {
  const [file, setFile] = useState<File | null>(null);
  const [icons, setIcons] = useState<Array<{ size: number; blob: Blob; url: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  const generate = async (incoming: File[]) => {
    const f = incoming[0];
    if (!f) return;
    setFile(f);
    setError(null);
    try {
      const loaded = await loadImageFile(f);
      const next: Array<{ size: number; blob: Blob; url: string }> = [];
      for (const size of APP_ICON_SIZES) {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas 2D unavailable.");
        ctx.drawImage(loaded.image, 0, 0, size, size);
        const blob = await canvasToBlob(canvas, "image/png");
        next.push({ size, blob, url: URL.createObjectURL(blob) });
      }
      setIcons(next);
      URL.revokeObjectURL(loaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate app icons.");
    }
  };

  return (
    <div className="space-y-4">
      <ImageDropzone
        onFiles={(f) => void generate(f)}
        accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
        title={file ? `Selected: ${file.name}` : "Drop a 1024×1024 square icon to export iOS & Android PNGs"}
        hint="Generates 1024, 512, 192, 180, 152, 120, 76 and 48 px PNG icons locally"
        compact={Boolean(file)}
      />
      {error && (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
          {error}
        </div>
      )}
      {icons.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-4">
          {icons.map((ic) => (
            <div key={ic.size} className={`${cardClass} flex flex-col items-center gap-2`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ic.url} alt={`${ic.size}x${ic.size} icon`} className="size-16 rounded-xl border border-[var(--border-subtle)] object-contain" />
              <span className="font-mono text-xs text-[var(--text-muted)]">{ic.size}×{ic.size}</span>
              <button
                type="button"
                onClick={() => downloadBlob(ic.blob, `app-icon-${ic.size}x${ic.size}.png`)}
                className={secondaryButton}
              >
                <Download className="size-3" aria-hidden="true" />
                PNG
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SocialPostPreview() {
  const [title, setTitle] = useState("tooldrop — 300+ Free Offline Browser Utilities");
  const [description, setDescription] = useState("Process PDFs, images, JSON, QR codes and calculators locally with zero server uploads.");
  const [domain, setDomain] = useState("tooldrop.online");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><label htmlFor="sp-title" className={labelClass}>OG / Meta Title</label><input id="sp-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} /></div>
        <div className="space-y-1.5"><label htmlFor="sp-dom" className={labelClass}>Domain</label><input id="sp-dom" type="text" value={domain} onChange={(e) => setDomain(e.target.value)} className={`${inputClass} font-mono`} /></div>
        <div className="space-y-1.5 sm:col-span-2"><label htmlFor="sp-desc" className={labelClass}>OG / Meta Description</label><input id="sp-desc" type="text" value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`${cardClass} space-y-2`}>
          <p className="text-xs font-medium text-[var(--text-muted)]">X / LinkedIn Link Card Preview</p>
          <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <div className="flex h-32 items-center justify-center bg-[var(--accent-soft)] font-mono text-xs text-[var(--accent-primary)]">
              1200 × 630 OG Image Preview
            </div>
            <div className="space-y-1 p-3">
              <p className="font-mono text-xs text-[var(--text-muted)]">{domain}</p>
              <p className="line-clamp-2 text-sm font-semibold text-[var(--text-primary)]">{title}</p>
              <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">{description}</p>
            </div>
          </div>
        </div>
        <div className={`${cardClass} space-y-2`}>
          <p className="text-xs font-medium text-[var(--text-muted)]">Search Snippet Preview</p>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
            <p className="font-mono text-xs text-[var(--text-muted)]">https://{domain}</p>
            <p className="mt-1 text-base font-semibold text-[var(--accent-primary)]">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
