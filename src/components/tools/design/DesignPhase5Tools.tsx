"use client";

import { useMemo, useRef, useState } from "react";
import { Copy, Check, Download, ImageUp } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  FONT_PAIRINGS,
  buildFaviconSvg,
  buildLogoSvg,
  buildNameBadgeSvg,
  buildNoiseTextureSvg,
  buildPosterSvg,
  buildWaveSvg,
  generateTailwindShades,
  suggestFontPairings,
  type FontPairing,
} from "@/lib/engines/phase30";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

interface MakerField {
  id: string;
  label: string;
  type: "text" | "number" | "color" | "select";
  defaultValue: string;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
  step?: number;
}

function downloadUrl(url: string, fileName: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
}

function downloadSvg(svg: string, fileName: string) {
  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  downloadUrl(url, fileName);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function svgToPngBlob(svg: string): Promise<Blob> {
  const widthMatch = /width="(\d+(?:\.\d+)?)"/.exec(svg);
  const heightMatch = /height="(\d+(?:\.\d+)?)"/.exec(svg);
  const width = Math.min(2000, Math.max(32, Number(widthMatch?.[1] ?? 640)));
  const height = Math.min(2000, Math.max(32, Number(heightMatch?.[1] ?? 640)));
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not render the SVG preview as PNG."));
      image.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available in this browser.");
    ctx.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create the PNG file."))), "image/png");
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function SvgDesignTool({
  slug,
  fields,
  render,
  fileName,
  previewBounded = true,
}: {
  slug: string;
  fields: MakerField[];
  render: (values: Record<string, string>) => string;
  fileName: string;
  previewBounded?: boolean;
}) {
  const defaults = useMemo(() => Object.fromEntries(fields.map((field) => [field.id, field.defaultValue])), [fields]);
  const [values, setValues] = useState<Record<string, string>>(defaults);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rendered = useMemo(() => {
    try {
      return { svg: render(values), error: null as string | null };
    } catch (err) {
      return { svg: "", error: err instanceof Error ? err.message : "Could not build this preview." };
    }
  }, [render, values]);

  const update = (id: string, value: string) => setValues((current) => ({ ...current, [id]: value }));

  const downloadPng = async () => {
    if (!rendered.svg) return;
    try {
      const blob = await svgToPngBlob(rendered.svg);
      const url = URL.createObjectURL(blob);
      downloadUrl(url, fileName.replace(/\.svg$/i, ".png"));
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export PNG.");
    }
  };

  const copySvg = async () => {
    if (!rendered.svg) return;
    try {
      await navigator.clipboard.writeText(rendered.svg);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setError("Clipboard access was blocked. Use Download SVG instead.");
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.id} className={`space-y-1.5 ${field.type === "color" ? "" : "sm:col-span-2"}`}>
            <label htmlFor={`${slug}-${field.id}`} className={labelClass}>{field.label}</label>
            {field.type === "select" ? (
              <select id={`${slug}-${field.id}`} value={values[field.id]} onChange={(e) => update(field.id, e.target.value)} className={selectClass}>
                {(field.options ?? []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : field.type === "color" ? (
              <div className="flex items-center gap-2">
                <input type="color" aria-label={`${field.label} picker`} value={values[field.id]} onChange={(e) => update(field.id, e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
                <input id={`${slug}-${field.id}`} type="text" value={values[field.id]} onChange={(e) => update(field.id, e.target.value)} className={inputClass} />
              </div>
            ) : (
              <input id={`${slug}-${field.id}`} type={field.type} min={field.min} max={field.max} step={field.step} value={values[field.id]} onChange={(e) => update(field.id, e.target.value)} className={inputClass} />
            )}
          </div>
        ))}
      </div>
      <div className="space-y-3">
        <div className="flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
          {rendered.error ? (
            <p role="alert" className="text-sm text-[var(--danger)]">{rendered.error}</p>
          ) : (
            <div
              className={`w-full [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full ${previewBounded ? "[&_svg]:max-h-[420px]" : ""}`}
              dangerouslySetInnerHTML={{ __html: rendered.svg }}
            />
          )}
        </div>
        {error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">{error}</div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void copySvg()} disabled={!rendered.svg} className={secondaryButton}>
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? "SVG copied" : "Copy SVG"}
          </button>
          <button type="button" onClick={() => rendered.svg && downloadSvg(rendered.svg, fileName)} disabled={!rendered.svg} className={secondaryButton}>
            <Download className="size-4" aria-hidden="true" /> Download SVG
          </button>
          <button type="button" onClick={() => void downloadPng()} disabled={!rendered.svg} className={primaryButton}>
            <Download className="size-4" aria-hidden="true" /> Download PNG
          </button>
        </div>
        <p className="text-xs text-[var(--text-muted)]">Generated locally in your browser. Nothing you type or upload leaves this device.</p>
      </div>
    </div>
  );
}

function posterFields(width: number, height: number, title: string): MakerField[] {
  return [
    { id: "title", label: "Headline", type: "text", defaultValue: title },
    { id: "subtitle", label: "Subtitle", type: "text", defaultValue: "Made simply in your browser" },
    { id: "footer", label: "Footer", type: "text", defaultValue: "tooldrop.online" },
    { id: "background", label: "Background", type: "color", defaultValue: "#0f172a" },
    { id: "foreground", label: "Text", type: "color", defaultValue: "#f8fafc" },
    { id: "accent", label: "Accent", type: "color", defaultValue: "#22c55e" },
    { id: "width", label: `Width (${width}px default)`, type: "number", defaultValue: String(width), min: 64, max: 2400 },
    { id: "height", label: `Height (${height}px default)`, type: "number", defaultValue: String(height), min: 64, max: 2400 },
  ];
}

function renderPoster(values: Record<string, string>): string {
  return buildPosterSvg({
    width: Number(values.width),
    height: Number(values.height),
    background: values.background,
    foreground: values.foreground,
    accent: values.accent,
    title: values.title,
    subtitle: values.subtitle,
    footer: values.footer,
  });
}

const posterRender = renderPoster;

export function FaviconFromText() {
  return (
    <SvgDesignTool
      slug="favicon-from-text"
      fileName="favicon.svg"
      previewBounded={false}
      fields={[
        { id: "text", label: "Letters (1–2)", type: "text", defaultValue: "TD" },
        { id: "background", label: "Background", type: "color", defaultValue: "#2563eb" },
        { id: "foreground", label: "Text", type: "color", defaultValue: "#ffffff" },
        { id: "shape", label: "Shape", type: "select", defaultValue: "rounded", options: [{ value: "circle", label: "Circle" }, { value: "rounded", label: "Rounded square" }, { value: "square", label: "Square" }] },
      ]}
      render={(v) => buildFaviconSvg({ text: v.text, background: v.background, foreground: v.foreground, shape: v.shape as "circle" | "rounded" | "square" })}
    />
  );
}

export function FlyerMakerSimple() {
  return <SvgDesignTool slug="flyer-maker-simple" fileName="flyer.svg" fields={posterFields(1080, 1440, "Community Meetup")} render={posterRender} />;
}

export function InstagramStoryMaker() {
  return <SvgDesignTool slug="instagram-story-maker" fileName="instagram-story.svg" fields={posterFields(1080, 1920, "New Drop Today")} render={posterRender} />;
}

export function OgImageMaker() {
  return <SvgDesignTool slug="og-image-maker" fileName="og-image.svg" fields={posterFields(1200, 630, "Build useful things faster")} render={posterRender} />;
}

export function PosterMakerSimple() {
  return <SvgDesignTool slug="poster-maker-simple" fileName="poster.svg" fields={posterFields(1080, 1350, "Open Studio Night")} render={posterRender} />;
}

export function YoutubeThumbnailMaker() {
  return <SvgDesignTool slug="youtube-thumbnail-maker" fileName="youtube-thumbnail.svg" fields={posterFields(1280, 720, "Watch This Next")} render={posterRender} />;
}

const logoFields: MakerField[] = [
  { id: "text", label: "Brand name", type: "text", defaultValue: "North & Co" },
  { id: "tagline", label: "Tagline", type: "text", defaultValue: "Design studio" },
  { id: "background", label: "Background", type: "color", defaultValue: "#ffffff" },
  { id: "foreground", label: "Text", type: "color", defaultValue: "#0f172a" },
  { id: "accent", label: "Accent", type: "color", defaultValue: "#2563eb" },
  { id: "shape", label: "Mark", type: "select", defaultValue: "circle", options: [{ value: "none", label: "No mark" }, { value: "circle", label: "Circle" }, { value: "square", label: "Square" }, { value: "diamond", label: "Diamond" }] },
];

function renderLogo(v: Record<string, string>) {
  return buildLogoSvg({ text: v.text, tagline: v.tagline, background: v.background, foreground: v.foreground, accent: v.accent, shape: v.shape as "none" | "circle" | "square" | "diamond" });
}

export function LogoTextMaker() {
  return <SvgDesignTool slug="logo-text-maker" fileName="logo-text.svg" fields={logoFields} render={renderLogo} />;
}

export function SimpleLogoMaker() {
  return <SvgDesignTool slug="simple-logo-maker" fileName="simple-logo.svg" fields={logoFields} render={renderLogo} />;
}

export function NameBadgeMaker() {
  return (
    <SvgDesignTool
      slug="name-badge-maker"
      fileName="name-badge.svg"
      fields={[
        { id: "name", label: "Name", type: "text", defaultValue: "Asha Rao" },
        { id: "role", label: "Role", type: "text", defaultValue: "Product Designer" },
        { id: "organization", label: "Organization", type: "text", defaultValue: "tooldrop" },
        { id: "background", label: "Background", type: "color", defaultValue: "#ffffff" },
        { id: "foreground", label: "Text", type: "color", defaultValue: "#0f172a" },
        { id: "accent", label: "Accent", type: "color", defaultValue: "#2563eb" },
      ]}
      render={(v) => buildNameBadgeSvg({ name: v.name, role: v.role, organization: v.organization, background: v.background, foreground: v.foreground, accent: v.accent })}
    />
  );
}

export function NoiseTextureGenerator() {
  return (
    <SvgDesignTool
      slug="noise-texture-generator"
      fileName="noise-texture.svg"
      fields={[
        { id: "size", label: "Size (px)", type: "number", defaultValue: "512", min: 64, max: 1024 },
        { id: "seed", label: "Seed", type: "number", defaultValue: "7" },
        { id: "density", label: "Dot density", type: "number", defaultValue: "900", min: 50, max: 4000 },
        { id: "opacity", label: "Opacity (0.02–0.8)", type: "number", defaultValue: "0.35", min: 0.02, max: 0.8, step: 0.01 },
        { id: "background", label: "Background", type: "color", defaultValue: "#111827" },
        { id: "foreground", label: "Noise colour", type: "color", defaultValue: "#ffffff" },
      ]}
      render={(v) => buildNoiseTextureSvg({ size: Number(v.size), seed: Number(v.seed), density: Number(v.density), opacity: Number(v.opacity), background: v.background, foreground: v.foreground })}
    />
  );
}

const waveFields: MakerField[] = [
  { id: "width", label: "Width (px)", type: "number", defaultValue: "1200", min: 160, max: 2400 },
  { id: "height", label: "Height (px)", type: "number", defaultValue: "180", min: 40, max: 1200 },
  { id: "color", label: "Wave colour", type: "color", defaultValue: "#2563eb" },
  { id: "background", label: "Background", type: "color", defaultValue: "#ffffff" },
  { id: "amplitude", label: "Wave height", type: "number", defaultValue: "40", min: 2, max: 300 },
  { id: "frequency", label: "Waves across (1–8)", type: "number", defaultValue: "2", min: 1, max: 8, step: 0.5 },
  { id: "layers", label: "Layers (1–4)", type: "number", defaultValue: "2", min: 1, max: 4 },
  { id: "flip", label: "Direction", type: "select", defaultValue: "false", options: [{ value: "false", label: "Top edge" }, { value: "true", label: "Flipped" }] },
];

function renderWave(v: Record<string, string>) {
  return buildWaveSvg({ width: Number(v.width), height: Number(v.height), color: v.color, background: v.background, amplitude: Number(v.amplitude), frequency: Number(v.frequency), layers: Number(v.layers), flip: v.flip === "true" });
}

export function SvgWaveGenerator() {
  return <SvgDesignTool slug="svg-wave-generator" fileName="wave.svg" fields={waveFields} render={renderWave} />;
}

export function WaveDividerGenerator() {
  return <SvgDesignTool slug="wave-divider-generator" fileName="wave-divider.svg" fields={waveFields} render={renderWave} />;
}

export function TailwindColorShadesGenerator() {
  const [hex, setHex] = useState("#2563eb");
  const [copied, setCopied] = useState(false);
  const outcome = useMemo(() => {
    try {
      const shades = generateTailwindShades(hex);
      const css = shades.map((shade) => `  --color-${shade.step}: ${shade.hex};`).join("\n");
      return { shades, output: `@theme {\n${css}\n}`, error: null as string | null };
    } catch (err) {
      return { shades: [], output: "", error: err instanceof Error ? err.message : "Could not generate shades." };
    }
  }, [hex]);

  const copy = async () => {
    if (!outcome.output) return;
    try {
      await navigator.clipboard.writeText(outcome.output);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures; download remains available.
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="tw-hex" className={labelClass}>Base hex colour</label>
          <div className="flex items-center gap-2">
            <input type="color" aria-label="Base colour picker" value={/^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#2563eb"} onChange={(e) => setHex(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
            <input id="tw-hex" value={hex} onChange={(e) => setHex(e.target.value)} className={inputClass} />
          </div>
        </div>
      </div>
      {outcome.error ? (
        <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">{outcome.error}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {outcome.shades.map((shade) => (
              <div key={shade.step} className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                <div className="h-16 w-full" style={{ backgroundColor: shade.hex }} />
                <div className="px-2 py-1.5 font-mono text-xs text-[var(--text-primary)]">
                  <div className="font-semibold">{shade.step}</div>
                  <div className="text-[var(--text-muted)]">{shade.hex}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelClass}>Tailwind v4 CSS variables</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => void copy()} className={secondaryButton}>
                  {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                  {copied ? "Copied" : "Copy CSS"}
                </button>
                <ResultActions value={outcome.output} fileName="tailwind-shades.css" mimeType="text/css" />
              </div>
            </div>
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 font-mono text-base text-[var(--text-primary)]">{outcome.output}</pre>
          </div>
        </>
      )}
    </div>
  );
}

export function FontPairingIdeas() {
  const [query, setQuery] = useState("editorial blog");
  const [count, setCount] = useState("3");
  const outcome = useMemo(() => {
    try {
      return { pairs: suggestFontPairings(query, Number(count)), error: null as string | null };
    } catch (err) {
      return { pairs: [] as FontPairing[], error: err instanceof Error ? err.message : "Could not find font pairings." };
    }
  }, [query, count]);
  const output = outcome.pairs
    .map((pair) => `${pair.heading} + ${pair.body}\nHeading: ${pair.headingStack}\nBody: ${pair.bodyStack}\nMood: ${pair.mood}`)
    .join("\n\n");

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="font-pair-query" className={labelClass}>Mood, industry or style</label>
          <input id="font-pair-query" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. editorial, playful, developer" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="font-pair-count" className={labelClass}>Number of pairings</label>
          <input id="font-pair-count" type="number" min={1} max={6} value={count} onChange={(e) => setCount(e.target.value)} className={inputClass} />
        </div>
      </div>
      {outcome.error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">{outcome.error}</div>}
      <div className="grid gap-3 md:grid-cols-2">
        {outcome.pairs.map((pair) => (
          <article key={pair.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">{pair.mood}</span>
              <span className="rounded-full border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]">{pair.tags.join(" · ")}</span>
            </div>
            <p className="mt-3 text-2xl font-bold leading-tight text-[var(--text-primary)]" style={{ fontFamily: pair.headingStack }}>{pair.example}</p>
            <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)]" style={{ fontFamily: pair.bodyStack }}>
              Pair {pair.heading} with {pair.body} for a clear, readable layout. This preview uses fonts already available on your device.
            </p>
            <pre className="mt-3 overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3 font-mono text-xs text-[var(--text-secondary)]">{`--font-heading: ${pair.headingStack};\n--font-body: ${pair.bodyStack};`}</pre>
          </article>
        ))}
      </div>
      <div className="flex justify-end">
        <ResultActions value={output} fileName="font-pairings.txt" />
      </div>
      <p className="text-xs text-[var(--text-muted)]">{FONT_PAIRINGS.length} local pairings available. No web fonts are downloaded.</p>
    </div>
  );
}

export function MockupPhoneScreenshotFrame() {
  const [imageUrl, setImageUrl] = useState<string>("");
  const [frameColor, setFrameColor] = useState("#111827");
  const [background, setBackground] = useState("#e5e7eb");
  const [error, setError] = useState<string | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const onFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file such as PNG, JPG or WebP.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      setImageUrl(url);
      setError(null);
      const img = new Image();
      img.onload = () => {
        imageRef.current = img;
      };
      img.src = url;
    };
    reader.onerror = () => setError("Could not read that image file.");
    reader.readAsDataURL(file);
  };

  const downloadPng = () => {
    const img = imageRef.current;
    if (!img) {
      setError("Choose a screenshot image first.");
      return;
    }
    const width = 1080;
    const height = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    const frameX = 90;
    const frameY = 120;
    const frameW = 900;
    const frameH = 1680;
    const radius = 96;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect(frameX, frameY, frameW, frameH, radius);
    ctx.fill();
    const pad = 26;
    const screenX = frameX + pad;
    const screenY = frameY + pad;
    const screenW = frameW - pad * 2;
    const screenH = frameH - pad * 2;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(screenX, screenY, screenW, screenH, radius - pad);
    ctx.clip();
    const scale = Math.max(screenW / img.width, screenH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, screenX + (screenW - drawW) / 2, screenY + (screenH - drawH) / 2, drawW, drawH);
    ctx.restore();
    const notchW = 260;
    ctx.fillStyle = frameColor;
    ctx.beginPath();
    ctx.roundRect((width - notchW) / 2, screenY + 18, notchW, 44, 22);
    ctx.fill();
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      downloadUrl(url, "phone-screenshot-mockup.png");
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="phone-shot" className={labelClass}>Screenshot image</label>
          <label htmlFor="phone-shot" className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-6 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--accent-primary)]">
            <ImageUp className="size-4" aria-hidden="true" />
            {imageUrl ? "Replace screenshot" : "Choose image from your device"}
          </label>
          <input id="phone-shot" type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="phone-frame-color" className={labelClass}>Frame colour</label>
            <div className="flex items-center gap-2">
              <input type="color" aria-label="Frame colour picker" value={frameColor} onChange={(e) => setFrameColor(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
              <input id="phone-frame-color" value={frameColor} onChange={(e) => setFrameColor(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="phone-bg-color" className={labelClass}>Background colour</label>
            <div className="flex items-center gap-2">
              <input type="color" aria-label="Background colour picker" value={background} onChange={(e) => setBackground(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
              <input id="phone-bg-color" value={background} onChange={(e) => setBackground(e.target.value)} className={inputClass} />
            </div>
          </div>
        </div>
        {error && <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">{error}</div>}
        <button type="button" onClick={downloadPng} disabled={!imageUrl} className={primaryButton}>
          <Download className="size-4" aria-hidden="true" /> Download PNG mockup
        </button>
        <p className="text-xs text-[var(--text-muted)]">The screenshot is read locally with FileReader and never uploaded.</p>
      </div>
      <div className="flex min-h-72 items-center justify-center rounded-2xl border border-[var(--border-subtle)] p-5" style={{ backgroundColor: background }}>
        <div className="w-full max-w-[230px] rounded-[2rem] p-2.5 shadow-xl" style={{ backgroundColor: frameColor }}>
          <div className="relative aspect-[9/19] overflow-hidden rounded-[1.55rem] bg-[var(--bg-card)]">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl} alt="Uploaded screenshot preview inside a phone frame" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center p-5 text-center text-xs text-[var(--text-muted)]">Choose a screenshot to preview it inside a phone frame</div>
            )}
            <div className="absolute left-1/2 top-2 h-3.5 w-20 -translate-x-1/2 rounded-full" style={{ backgroundColor: frameColor }} />
          </div>
        </div>
      </div>
    </div>
  );
}
