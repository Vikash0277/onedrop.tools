"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { toCanvas, toSVG } from "bwip-js/browser";
import { Download, ImageUp, Loader2, QrCode } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { embedLogoInQrSvg } from "@/lib/engines/qr";
import {
  buildBitcoinQr,
  buildEventQr,
  buildLocationQr,
  buildMailtoLink,
  buildPdfLinkQr,
  buildPhoneQr,
  buildSocialProfileUrl,
  buildTelegramLink,
  isbn13FromInput,
  normalizeEan13,
  normalizeUpca,
} from "@/lib/engines/phase31";
import { loadImageFile } from "@/lib/image";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const textareaClass =
  "min-h-24 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

interface QrField {
  id: string;
  label: string;
  type: "text" | "textarea" | "number" | "select";
  defaultValue: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

function triggerDownload(url: string, fileName: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
}

function QrPayloadTool({
  slug,
  fields,
  build,
  fileName,
  note,
}: {
  slug: string;
  fields: QrField[];
  build: (values: Record<string, string>) => string;
  fileName: string;
  note?: string;
}) {
  const defaults = useMemo(() => Object.fromEntries(fields.map((field) => [field.id, field.defaultValue])), [fields]);
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [pngUrl, setPngUrl] = useState("");
  const [svg, setSvg] = useState("");
  const [renderError, setRenderError] = useState<string | null>(null);

  const outcome = useMemo(() => {
    try {
      return { payload: build(values), error: null as string | null };
    } catch (err) {
      return { payload: "", error: err instanceof Error ? err.message : "Could not build the QR payload." };
    }
  }, [build, values]);

  useEffect(() => {
    if (!outcome.payload) {
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const nextPng = await QRCode.toDataURL(outcome.payload, { width: 480, margin: 2, errorCorrectionLevel: "M" });
        const nextSvg = await QRCode.toString(outcome.payload, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
        if (!cancelled) {
          setPngUrl(nextPng);
          setSvg(nextSvg);
          setRenderError(null);
        }
      } catch (err) {
        if (!cancelled) setRenderError(err instanceof Error ? err.message : "Could not render this QR code.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [outcome.payload]);

  const activePng = outcome.payload ? pngUrl : "";
  const activeSvg = outcome.payload ? svg : "";

  const downloadPng = () => {
    if (!activePng) return;
    triggerDownload(activePng, `${fileName}.png`);
  };

  const downloadSvgFile = () => {
    if (!activeSvg) return;
    const blob = new Blob([activeSvg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `${fileName}.svg`);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const update = (id: string, value: string) => setValues((current) => ({ ...current, [id]: value }));

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.id} className={`space-y-1.5 ${field.type === "textarea" || field.type === "select" ? "sm:col-span-2" : ""}`}>
            <label htmlFor={`${slug}-${field.id}`} className={labelClass}>{field.label}</label>
            {field.type === "textarea" ? (
              <textarea id={`${slug}-${field.id}`} value={values[field.id]} placeholder={field.placeholder} onChange={(e) => update(field.id, e.target.value)} className={textareaClass} />
            ) : field.type === "select" ? (
              <select id={`${slug}-${field.id}`} value={values[field.id]} onChange={(e) => update(field.id, e.target.value)} className={selectClass}>
                {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : (
              <input id={`${slug}-${field.id}`} type={field.type} value={values[field.id]} placeholder={field.placeholder} onChange={(e) => update(field.id, e.target.value)} className={inputClass} />
            )}
          </div>
        ))}
        {note && <p className="text-xs leading-relaxed text-[var(--text-muted)] sm:col-span-2">{note}</p>}
      </div>
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex min-h-64 items-center justify-center">
          {outcome.error ? (
            <p role="alert" className="text-sm text-[var(--danger)]">{outcome.error}</p>
          ) : activeSvg ? (
            <div className="w-56 max-w-full rounded-xl bg-white p-2" dangerouslySetInnerHTML={{ __html: activeSvg }} />
          ) : (
            <div className="flex h-52 w-52 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
              <QrCode className="mr-1.5 size-4" aria-hidden="true" /> Preparing QR code
            </div>
          )}
        </div>
        {renderError && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{renderError}</div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadPng} disabled={!activePng} className={primaryButton}>
            <Download className="size-4" aria-hidden="true" /> Download PNG
          </button>
          <button type="button" onClick={downloadSvgFile} disabled={!activeSvg} className={secondaryButton}>
            <Download className="size-4" aria-hidden="true" /> Download SVG
          </button>
        </div>
        {outcome.payload && (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Encoded payload</span>
              <ResultActions value={outcome.payload} fileName={`${fileName}.txt`} />
            </div>
            <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-all rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-sm text-[var(--text-primary)]">{outcome.payload}</pre>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Phase 31 QR tools ───────────────────────────────────────────────────── */

export function BitcoinQrCodeGenerator() {
  return (
    <QrPayloadTool
      slug="bitcoin-qr-code-generator"
      fileName="bitcoin-qr"
      note="Encodes a bitcoin: payment URI. Double-check the address before sharing; this tool does not connect to the Bitcoin network."
      fields={[
        { id: "address", label: "Bitcoin address", type: "text", defaultValue: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh" },
        { id: "amount", label: "Amount (BTC, optional)", type: "text", defaultValue: "0.001" },
        { id: "label", label: "Label (optional)", type: "text", defaultValue: "Coffee" },
        { id: "message", label: "Message (optional)", type: "text", defaultValue: "Thanks!" },
      ]}
      build={(v) => buildBitcoinQr(v.address, v.amount, v.label, v.message)}
    />
  );
}

export function EventQrCodeGenerator() {
  return (
    <QrPayloadTool
      slug="event-qr-code-generator"
      fileName="event-qr"
      note="Encodes a compact iCalendar VEVENT payload from the details you enter."
      fields={[
        { id: "title", label: "Event title", type: "text", defaultValue: "Product meetup" },
        { id: "start", label: "Start (YYYY-MM-DDTHH:MM)", type: "text", defaultValue: "2026-06-20T10:00" },
        { id: "end", label: "End (YYYY-MM-DDTHH:MM)", type: "text", defaultValue: "2026-06-20T12:00" },
        { id: "location", label: "Location", type: "text", defaultValue: "Community Hall, Pune" },
        { id: "description", label: "Description", type: "textarea", defaultValue: "Short talk and open demo session." },
      ]}
      build={(v) => buildEventQr({ title: v.title, start: v.start, end: v.end, location: v.location, description: v.description })}
    />
  );
}

export function LocationQrCodeGenerator() {
  return (
    <QrPayloadTool
      slug="location-qr-code-generator"
      fileName="location-qr"
      fields={[
        { id: "latitude", label: "Latitude", type: "text", defaultValue: "28.6139" },
        { id: "longitude", label: "Longitude", type: "text", defaultValue: "77.2090" },
        { id: "label", label: "Place label (optional)", type: "text", defaultValue: "New Delhi" },
      ]}
      build={(v) => buildLocationQr(Number(v.latitude), Number(v.longitude), v.label)}
    />
  );
}

export function MailtoLinkGenerator() {
  return (
    <QrPayloadTool
      slug="mailto-link-generator"
      fileName="mailto-qr"
      note="Scans open the default mail app with the recipient, subject and body pre-filled."
      fields={[
        { id: "to", label: "Recipient email", type: "text", defaultValue: "hello@example.com" },
        { id: "subject", label: "Subject", type: "text", defaultValue: "Quick question" },
        { id: "body", label: "Message body", type: "textarea", defaultValue: "Hi, I would like to know more." },
      ]}
      build={(v) => buildMailtoLink(v.to, v.subject, v.body)}
    />
  );
}

export function PdfQrCodeGeneratorLink() {
  return (
    <QrPayloadTool
      slug="pdf-qr-code-generator-link"
      fileName="pdf-link-qr"
      note="Enter a public PDF URL. The file is not uploaded or fetched by this tool."
      fields={[
        { id: "url", label: "PDF URL", type: "text", defaultValue: "https://example.com/brochure.pdf" },
        { id: "title", label: "Link label (optional)", type: "text", defaultValue: "Brochure" },
      ]}
      build={(v) => buildPdfLinkQr(v.url, v.title)}
    />
  );
}

export function PhoneQrCodeGenerator() {
  return (
    <QrPayloadTool
      slug="phone-qr-code-generator"
      fileName="phone-qr"
      note="Scans start a phone dialler with this number filled in."
      fields={[{ id: "phone", label: "Phone number", type: "text", defaultValue: "+91 98765 43210" }]}
      build={(v) => buildPhoneQr(v.phone)}
    />
  );
}

export function SocialMediaQrCodeGenerator() {
  return (
    <QrPayloadTool
      slug="social-media-qr-code-generator"
      fileName="social-qr"
      fields={[
        { id: "platform", label: "Platform", type: "select", defaultValue: "instagram", options: [
          { value: "instagram", label: "Instagram" },
          { value: "x", label: "X (Twitter)" },
          { value: "linkedin", label: "LinkedIn" },
          { value: "facebook", label: "Facebook" },
          { value: "youtube", label: "YouTube" },
          { value: "github", label: "GitHub" },
          { value: "tiktok", label: "TikTok" },
        ] },
        { id: "handle", label: "Username or handle", type: "text", defaultValue: "tooldrop" },
      ]}
      build={(v) => buildSocialProfileUrl(v.platform, v.handle)}
    />
  );
}

export function TelegramLinkGenerator() {
  return (
    <QrPayloadTool
      slug="telegram-link-generator"
      fileName="telegram-qr"
      fields={[
        { id: "username", label: "Telegram username", type: "text", defaultValue: "tooldrop" },
        { id: "message", label: "Pre-filled message (optional)", type: "textarea", defaultValue: "Hello!" },
      ]}
      build={(v) => buildTelegramLink(v.username, v.message)}
    />
  );
}

/* ── Barcode tools ──────────────────────────────────────────────────────── */

type BarcodeKind = "code128" | "code39" | "datamatrix" | "pdf417" | "ean13" | "upca" | "isbn";

function BarcodeTool({
  slug,
  kind,
  label,
  defaultValue,
  normalize,
  placeholder,
}: {
  slug: string;
  kind: BarcodeKind;
  label: string;
  defaultValue: string;
  normalize?: (value: string) => string;
  placeholder?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState(defaultValue);
  const [scale, setScale] = useState(kind === "datamatrix" ? "4" : "3");
  const [height, setHeight] = useState(kind === "datamatrix" ? "14" : "18");
  const [showText, setShowText] = useState(kind !== "datamatrix");
  const [error, setError] = useState<string | null>(null);

  const normalized = useMemo(() => {
    try {
      if (!text.trim()) throw new Error(`Enter a value to encode as ${label}.`);
      return { value: normalize ? normalize(text) : text.trim(), error: null as string | null };
    } catch (err) {
      return { value: "", error: err instanceof Error ? err.message : "Could not prepare the barcode value." };
    }
  }, [label, normalize, text]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !normalized.value) {
      queueMicrotask(() => setError(null));
      return;
    }
    try {
      toCanvas(canvas, {
        bcid: kind === "isbn" ? "ean13" : kind,
        text: normalized.value,
        scale: Number(scale) || 3,
        height: Number(height) || 18,
        includetext: kind === "datamatrix" ? false : showText,
        textxalign: "center",
        backgroundcolor: "FFFFFF",
      });
      queueMicrotask(() => setError(null));
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not render this barcode.";
      queueMicrotask(() => setError(message));
    }
  }, [height, kind, normalized.value, scale, showText]);

  const getSvg = () => {
    if (!normalized.value) throw new Error("Enter a valid value first.");
    return toSVG({
      bcid: kind === "isbn" ? "ean13" : kind,
      text: normalized.value,
      scale: Number(scale) || 3,
      height: Number(height) || 18,
      includetext: kind === "datamatrix" ? false : showText,
      textxalign: "center",
      backgroundcolor: "FFFFFF",
    });
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas || !normalized.value) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${slug}.png`);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  const downloadSvg = () => {
    try {
      const svg = getSvg();
      const blob = new Blob([svg], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      triggerDownload(url, `${slug}.svg`);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export SVG.");
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor={`${slug}-text`} className={labelClass}>{label}</label>
          <input id={`${slug}-text`} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} className={inputClass} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor={`${slug}-scale`} className={labelClass}>Bar width scale (1–6)</label>
            <input id={`${slug}-scale`} type="number" min={1} max={6} value={scale} onChange={(e) => setScale(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor={`${slug}-height`} className={labelClass}>Height (mm)</label>
            <input id={`${slug}-height`} type="number" min={5} max={80} value={height} onChange={(e) => setHeight(e.target.value)} className={inputClass} />
          </div>
        </div>
        {kind !== "datamatrix" && (
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} className="accent-[var(--accent-primary)]" />
            Show human-readable text under the barcode
          </label>
        )}
        {normalized.error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">{normalized.error}</div>}
        {normalized.value && (
          <p className="break-all text-xs text-[var(--text-muted)]">Encoded value: <span className="font-mono text-[var(--text-secondary)]">{normalized.value}</span></p>
        )}
      </div>
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex min-h-44 items-center justify-center overflow-auto">
          <canvas ref={canvasRef} aria-label={`${label} preview`} className={`max-w-full rounded-lg bg-white p-2 ${normalized.value ? "" : "hidden"}`} />
          {!normalized.value && !normalized.error && <p className="text-sm text-[var(--text-muted)]">Enter a value to preview the barcode.</p>}
        </div>
        {error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{error}</div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadPng} disabled={!normalized.value} className={primaryButton}><Download className="size-4" aria-hidden="true" /> Download PNG</button>
          <button type="button" onClick={downloadSvg} disabled={!normalized.value} className={secondaryButton}><Download className="size-4" aria-hidden="true" /> Download SVG</button>
        </div>
      </div>
    </div>
  );
}

export function Code128Generator() {
  return <BarcodeTool slug="code128-generator" kind="code128" label="Code 128 value" defaultValue="TOOLDROP-2026-001" />;
}

export function Code39Generator() {
  return <BarcodeTool slug="code39-generator" kind="code39" label="Code 39 value (A–Z, 0–9, - . space $ / + %)" defaultValue="TOOLDROP-39" normalize={(value) => {
    const upper = value.toUpperCase();
    if (!/^[A-Z0-9\-. $/+%]+$/.test(upper)) throw new Error("Code 39 supports uppercase letters, digits, spaces and - . $ / + %.");
    return upper;
  }} />;
}

export function DataMatrixGenerator() {
  return <BarcodeTool slug="data-matrix-generator" kind="datamatrix" label="Data Matrix value" defaultValue="ITEM-2026-0042" />;
}

export function Pdf417Generator() {
  return <BarcodeTool slug="pdf417-generator" kind="pdf417" label="PDF417 value" defaultValue="Order 1234 · Dispatch 2026-06-20" />;
}

export function Ean13Generator() {
  return <BarcodeTool slug="ean13-generator" kind="ean13" label="EAN-13 value (12 or 13 digits)" defaultValue="400638133393" normalize={(value) => normalizeEan13(value).digits} />;
}

export function IsbnBarcodeGenerator() {
  return <BarcodeTool slug="isbn-barcode-generator" kind="isbn" label="ISBN-10 or ISBN-13" defaultValue="978-0-306-40615-7" normalize={(value) => isbn13FromInput(value).isbn13} />;
}

export function UpcAGenerator() {
  return <BarcodeTool slug="upc-a-generator" kind="upca" label="UPC-A value (11 or 12 digits)" defaultValue="03600029145" normalize={(value) => normalizeUpca(value).digits} />;
}

/* ── QR with logo and image reader ──────────────────────────────────────── */

export function QrCodeWithLogo() {
  const [text, setText] = useState("https://tooldrop.online");
  const [foreground, setForeground] = useState("#0f172a");
  const [background, setBackground] = useState("#ffffff");
  const [logo, setLogo] = useState("");
  const [svg, setSvg] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!text.trim()) return;
    let cancelled = false;
    void (async () => {
      try {
        const base = await QRCode.toString(text.trim(), {
          type: "svg",
          margin: 2,
          errorCorrectionLevel: "H",
          color: { dark: foreground, light: background },
        });
        const next = logo ? embedLogoInQrSvg(base, logo, background) : base;
        if (!cancelled) {
          setSvg(next);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not render QR code.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [background, foreground, logo, text]);

  const onLogo = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose a PNG, JPG, SVG or WebP logo image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Keep the logo under 2 MB so the QR code stays readable.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogo(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => setError("Could not read that logo file.");
    reader.readAsDataURL(file);
  };

  const downloadLogoSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, "qr-with-logo.svg");
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const downloadLogoPng = async () => {
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Could not render the QR SVG as PNG."));
        image.src = url;
      });
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas is unavailable.");
      ctx.drawImage(image, 0, 0, 1024, 1024);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const pngUrl = URL.createObjectURL(blob);
        triggerDownload(pngUrl, "qr-with-logo.png");
        window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
      }, "image/png");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export PNG.");
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="qr-logo-text" className={labelClass}>QR content or URL</label>
          <textarea id="qr-logo-text" value={text} onChange={(e) => setText(e.target.value)} className={textareaClass} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="qr-logo-fg" className={labelClass}>Foreground</label>
            <div className="flex items-center gap-2">
              <input type="color" aria-label="Foreground picker" value={foreground} onChange={(e) => setForeground(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
              <input id="qr-logo-fg" value={foreground} onChange={(e) => setForeground(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="qr-logo-bg" className={labelClass}>Background</label>
            <div className="flex items-center gap-2">
              <input type="color" aria-label="Background picker" value={background} onChange={(e) => setBackground(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
              <input id="qr-logo-bg" value={background} onChange={(e) => setBackground(e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="qr-logo-file" className={labelClass}>Centre logo (optional, under 2 MB)</label>
          <label htmlFor="qr-logo-file" className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)] hover:border-[var(--accent-primary)]">
            <ImageUp className="size-4" aria-hidden="true" /> {logo ? "Replace logo image" : "Choose logo image from your device"}
          </label>
          <input id="qr-logo-file" type="file" accept="image/*" className="sr-only" onChange={(e) => onLogo(e.target.files?.[0])} />
          {logo && <button type="button" onClick={() => setLogo("")} className="text-xs font-medium text-[var(--text-secondary)] underline">Remove logo</button>}
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        <div className="flex min-h-64 items-center justify-center">
          {svg && !error ? (
            <div className="w-60 max-w-full overflow-hidden rounded-xl" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <p className="text-sm text-[var(--text-muted)]">Enter content to create a QR code.</p>
          )}
        </div>
        {error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{error}</div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={downloadLogoSvg} disabled={!svg || !!error} className={primaryButton}><Download className="size-4" aria-hidden="true" /> Download SVG</button>
          <button type="button" onClick={() => void downloadLogoPng()} disabled={!svg || !!error} className={secondaryButton}><Download className="size-4" aria-hidden="true" /> Download PNG</button>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Error correction is set to High so the centre logo can be scanned. Test the result with your phone before printing.</p>
      </div>
    </div>
  );
}

export function QrCodeFromImageReader() {
  const [result, setResult] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const scanFile = async (file?: File) => {
    if (!file) return;
    setError(null);
    setResult("");
    setBusy(true);
    setFileName(file.name);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    try {
      const loaded = await loadImageFile(file);
      try {
        const { default: jsQR } = await import("jsqr");
        const maxEdge = 1600;
        const scale = Math.min(1, maxEdge / Math.max(loaded.width, loaded.height));
        const width = Math.max(1, Math.round(loaded.width * scale));
        const height = Math.max(1, Math.round(loaded.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Canvas 2D is unavailable in this browser.");
        ctx.drawImage(loaded.image, 0, 0, width, height);
        const data = ctx.getImageData(0, 0, width, height);
        const found = jsQR(data.data, width, height, { inversionAttempts: "attemptBoth" });
        if (!found?.data) throw new Error("No QR code was found. Try a sharper image with the full code visible.");
        setResult(found.data);
      } finally {
        URL.revokeObjectURL(loaded.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read a QR code from this image.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="qr-reader-file" className={labelClass}>QR code image</label>
          <label htmlFor="qr-reader-file" className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)]">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <ImageUp className="size-4" aria-hidden="true" />}
            {busy ? "Reading image…" : "Choose a QR code image"}
          </label>
          <input id="qr-reader-file" type="file" accept="image/*" className="sr-only" onChange={(e) => void scanFile(e.target.files?.[0])} />
        </div>
        {error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">{error}</div>}
        {result && (
          <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Decoded text</span>
              <ResultActions value={result} fileName="decoded-qr.txt" />
            </div>
            <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-all font-mono text-base text-[var(--text-primary)]">{result}</pre>
            {/^https?:\/\//i.test(result) && (
              <a href={result} target="_blank" rel="noopener noreferrer" className="inline-flex text-sm font-medium text-[var(--accent-primary)] underline">Open link in a new tab</a>
            )}
          </div>
        )}
      </div>
      <div className="flex min-h-64 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={previewUrl} alt={fileName ? `Preview of ${fileName}` : "Uploaded QR image preview"} className="max-h-80 max-w-full rounded-xl object-contain" />
        ) : (
          <p className="text-sm text-[var(--text-muted)]">The image is decoded locally in your browser with jsQR and never uploaded.</p>
        )}
      </div>
    </div>
  );
}
