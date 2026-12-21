"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  FileText,
  Code2,
  Scissors,
  Type,
  Copy,
  Check,
  Palette,
  LayoutGrid,
  Upload,
  AlertCircle,
  Image as ImageIcon,
  ShieldCheck,
  Table2,
  Wrench,
  Briefcase,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  TOOLS,
  CATEGORY_LABELS,
  CATEGORY_META,
  CATEGORY_ORDER,
  ToolCategory,
  isToolCategory,
} from "@/config/tools";
import { detectToolForFile } from "@/lib/fileDetector";
import { setPendingFiles } from "@/lib/pendingInputStore";
import { IconRail, CategoryFilter } from "@/components/shell/IconRail";
import { DropAnywhere } from "@/components/shell/DropAnywhere";
import { SpotlightModal } from "@/components/shell/SpotlightModal";
import { TopSearchBar } from "@/components/shell/TopSearchBar";
import { ToolIcon } from "@/components/ui/ToolIcon";

const SAMPLE_SNIPPET = `{
  "app": "tooldrop",
  "mode": "client-side",
  "tools": {
    "count": 6,
    "privacy": "100% local",
    "loginRequired": false
  }
}`;

const LOREM_SAMPLES = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
];

const COLOR_SWATCHES = ["#ec4899", "#10b981", "#d97706", "#8b5cf6"];

interface DetectedPreview {
  name: string;
  sizeLabel: string;
  detectedType: string;
  isSample: boolean;
  file?: File;
  suggestedSlugs: string[];
  actions: { label: string; slug: string }[];
}

const SAMPLE_PREVIEWS: Record<"pdf" | "image" | "json", DetectedPreview> = {
  pdf: {
    name: "report.pdf",
    sizeLabel: "4.2 MB",
    detectedType: "PDF",
    isSample: true,
    suggestedSlugs: ["compress-pdf"],
    actions: [
      { label: "Compress", slug: "compress-pdf" },
      { label: "Optimize", slug: "compress-pdf" },
    ],
  },
  image: {
    name: "hero.png",
    sizeLabel: "2.4 MB",
    detectedType: "PNG Image",
    isSample: true,
    suggestedSlugs: ["png-to-jpg", "image-compressor", "image-resizer", "background-remover"],
    actions: [
      { label: "PNG → JPG", slug: "png-to-jpg" },
      { label: "Compress", slug: "image-compressor" },
      { label: "Resize", slug: "image-resizer" },
      { label: "Remove BG", slug: "background-remover" },
    ],
  },
  json: {
    name: "payload.json",
    sizeLabel: "18 KB",
    detectedType: "JSON",
    isSample: true,
    suggestedSlugs: ["json-formatter"],
    actions: [
      { label: "Beautify", slug: "json-formatter" },
      { label: "Minify", slug: "json-formatter" },
      { label: "Validate", slug: "json-formatter" },
    ],
  },
};

const QUICK_SHORTCUTS = [
  { label: "Create GST Invoice", slug: "gst-invoice-generator" },
  { label: "GST Calculator", slug: "gst-calculator" },
  { label: "Compress a PDF", slug: "compress-pdf" },
  { label: "PNG to JPG", slug: "png-to-jpg" },
  { label: "JPG to PNG", slug: "jpg-to-png" },
  { label: "Compress image", slug: "image-compressor" },
  { label: "Resize image", slug: "image-resizer" },
  { label: "Remove background", slug: "background-remover" },
  { label: "Change background color", slug: "background-color-changer" },
  { label: "Format JSON", slug: "json-formatter" },
  { label: "Make a QR code", slug: "link-to-qr-generator" },
];

const BESPOKE_SLUGS = new Set([
  "json-formatter",
  "link-to-qr-generator",
  "color-picker",
  "image-converter",
  "compress-pdf",
  "lorem-ipsum-generator",
]);

const CATEGORY_ICONS: Record<ToolCategory, typeof FileText> = {
  business: Briefcase,
  pdf: FileText,
  image: ImageIcon,
  developer: Code2,
  text: Type,
  data: Table2,
  security: ShieldCheck,
  design: Palette,
  utilities: Wrench,
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function hexToRgbString(hex: string): string {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return "rgb(37, 99, 235)";
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

export function Dashboard() {
  const router = useRouter();
  const [railExpanded, setRailExpanded] = useLocalStorage(
    "onedrop:rail-expanded",
    true
  );
  const [pinnedSlugs] = useLocalStorage<string[]>("onedrop:pinned-tools", []);
  const [recentSlugs, setRecentSlugs] = useLocalStorage<string[]>(
    "onedrop:recent-tools",
    []
  );
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [splitPos, setSplitPos] = useState(48);
  const [copiedJson, setCopiedJson] = useState(false);
  const [copiedLorem, setCopiedLorem] = useState(false);
  const [qrUrl, setQrUrl] = useState("");
  const [colorHex, setColorHex] = useState("#2563eb");
  const [qrCanvasEl, setQrCanvasEl] = useState<HTMLCanvasElement | null>(null);

  const [detected, setDetected] = useState<DetectedPreview>(SAMPLE_PREVIEWS.pdf);
  const [cardDragOver, setCardDragOver] = useState(false);
  const [cardDropError, setCardDropError] = useState<string | null>(null);
  const dropInputRef = useRef<HTMLInputElement>(null);

  const recordRecent = (slug: string) => {
    setRecentSlugs((prev) =>
      [slug, ...prev.filter((s) => s !== slug)].slice(0, 16)
    );
  };

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("category");
    if (isToolCategory(param)) {
      queueMicrotask(() => setActiveCategory(param));
    }
    queueMicrotask(() => setQrUrl(window.location.origin));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSpotlightOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!qrCanvasEl) return;
    const value = qrUrl.trim() || window.location.origin;
    QRCode.toCanvas(qrCanvasEl, value, {
      width: 112,
      margin: 1,
      color: {
        dark: "#09090b",
        light: "#ffffff",
      },
    }).catch(() => {});
  }, [qrUrl, qrCanvasEl]);

  const handleCopyJson = async () => {
    await navigator.clipboard.writeText(SAMPLE_SNIPPET);
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 1600);
  };

  const handleCopyLorem = async () => {
    await navigator.clipboard.writeText(LOREM_SAMPLES.join("\n\n"));
    setCopiedLorem(true);
    window.setTimeout(() => setCopiedLorem(false), 1600);
  };

  const handleUniversalCardFile = (file: File) => {
    const matchedTool = detectToolForFile(file);
    if (!matchedTool) {
      setCardDropError(
        `Unsupported file "${file.name}". Try .pdf, .png, .jpg, .webp, or .json.`
      );
      return;
    }
    setCardDropError(null);
    setDetected({
      name: file.name,
      sizeLabel: formatBytes(file.size),
      detectedType: matchedTool.category.toUpperCase(),
      isSample: false,
      file,
      suggestedSlugs: [matchedTool.slug],
      actions: [{ label: `Open in ${matchedTool.name}`, slug: matchedTool.slug }],
    });
  };

  const openDetectedTool = (slug: string) => {
    recordRecent(slug);
    if (detected.file) {
      setPendingFiles(slug, [detected.file]);
      window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
    }
    router.push(`/${slug}`);
  };

  const inCategory = (category: ToolCategory) =>
    activeCategory === "all" || activeCategory === category;

  const isFiltered = activeCategory !== "all";
  const directoryTools = isFiltered
    ? TOOLS.filter(
        (tool) =>
          tool.category === activeCategory && !BESPOKE_SLUGS.has(tool.slug)
      )
    : [];
  const categoryToolCount = TOOLS.filter(
    (t) => activeCategory === "all" || t.category === activeCategory
  ).length;

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <IconRail
        expanded={railExpanded}
        onToggleExpand={() => setRailExpanded((prev) => !prev)}
        pinnedSlugs={pinnedSlugs}
        recentSlugs={recentSlugs}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
      />

      {/* Main Content Area */}
      <div className="dashboard-content flex min-w-0 max-w-full flex-1 flex-col px-5 pb-10 pt-6 sm:px-8 md:px-10">
        {/* Top Large Search / Paste / Drop Bar + Works Offline Badge */}
        <header className="dashboard-search mb-10 min-w-0">
          <TopSearchBar onOpenSpotlight={() => setSpotlightOpen(true)} />
        </header>

        {/* Headline + One-Click Shortcuts */}
        <section className="mb-7 min-w-0 w-full" aria-labelledby="hero-heading">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--accent-primary)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                Your everyday workspace
              </div>
            <h1
              id="hero-heading"
              className="dashboard-hero-title font-display text-3xl font-semibold text-[var(--text-primary)] sm:text-[42px]"
            >
              Make busywork disappear.
            </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)]">
                The little tools that make your day move faster. Pick one, or drop a file to get started.
              </p>
            </div>
            {isFiltered && (
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Showing {CATEGORY_LABELS[activeCategory]} · Reset
              </button>
            )}
          </div>

          <div className="quick-shortcuts mt-5 flex w-full max-w-full gap-2 overflow-x-auto pt-1 pb-1">
            {QUICK_SHORTCUTS.map((shortcut) => (
              <Link
                key={shortcut.slug}
                href={`/${shortcut.slug}`}
                onClick={() => recordRecent(shortcut.slug)}
                className="shrink-0 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]"
              >
                {shortcut.label}
              </Link>
            ))}
          </div>
        </section>

        {/* Bento Grid: Universal Drop Card + Varied-Size Live Tools */}
        <div
          className={`grid grid-cols-1 gap-4 ${
            isFiltered
              ? "md:grid-cols-6 lg:grid-cols-12"
              : "md:grid-cols-6 lg:grid-cols-12"
          }`}
        >
          {/* Left Column (6 cols × 2 rows): Universal Drop Card */}
          {!isFiltered && (
            <section
              onDragOver={(e) => {
                if (e.dataTransfer?.types.includes("Files")) {
                  e.preventDefault();
                  e.stopPropagation();
                  setCardDragOver(true);
                }
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCardDragOver(false);
              }}
              onDrop={(e) => {
                if (e.dataTransfer?.files?.length) {
                  e.preventDefault();
                  e.stopPropagation();
                  setCardDragOver(false);
                  handleUniversalCardFile(e.dataTransfer.files[0]);
                }
              }}
              className={`bento-card flex flex-col justify-between p-5 transition-colors md:col-span-6 lg:col-span-6 lg:row-span-2 ${
                cardDragOver
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
                  : ""
              }`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="inline-flex rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                    Universal drop
                  </span>

                  <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[10px] font-medium">
                    {(["pdf", "image", "json"] as const).map((sampleKey) => (
                      <button
                        key={sampleKey}
                        type="button"
                        onClick={() => {
                          setCardDropError(null);
                          setDetected(SAMPLE_PREVIEWS[sampleKey]);
                        }}
                        className={`rounded-full px-2 py-0.5 uppercase transition-colors ${
                          detected.isSample &&
                          detected.name === SAMPLE_PREVIEWS[sampleKey].name
                            ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        .{sampleKey === "image" ? "png" : sampleKey}
                      </button>
                    ))}
                  </div>
                </div>

                <h2 className="font-display text-xl font-bold leading-snug tracking-tight text-[var(--text-primary)] sm:text-2xl">
                  Drop anything.
                  <br />
                  We pick the tool.
                </h2>
              </div>

              {/* Inner Dashed Dropzone */}
              <div className="my-4">
                <input
                  ref={dropInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUniversalCardFile(file);
                  }}
                  className="hidden"
                  aria-hidden="true"
                />

                <button
                  type="button"
                  onClick={() => dropInputRef.current?.click()}
                  className="flex w-full flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-10 text-center transition-colors hover:border-[var(--accent-primary)]"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                    <Upload className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    Drop files or paste text
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    .pdf · .png · .jpg · .webp · .json
                  </span>
                </button>
              </div>

              {/* Bottom Detected File & Suggested Tools Bar */}
              <div>
                {cardDropError && (
                  <div className="mb-2 flex items-center gap-2 rounded-xl border border-[var(--warning)] bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--text-primary)]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[var(--warning)]" aria-hidden="true" />
                    <span>{cardDropError}</span>
                  </div>
                )}

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <div className="flex items-center gap-2 text-xs">
                    <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" aria-hidden="true" />
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {detected.name}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      detected as {detected.detectedType}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {detected.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        onClick={() => openDetectedTool(action.slug)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Right Top (6 cols): JSON Formatter */}
          {inCategory("developer") && (
            <section
              onClick={() => {
                recordRecent("json-formatter");
                router.push("/json-formatter");
              }}
              className="bento-card flex cursor-pointer flex-col justify-between p-4 md:col-span-6 lg:col-span-6"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <Link
                    href="/json-formatter"
                    onClick={(e) => {
                      e.stopPropagation();
                      recordRecent("json-formatter");
                    }}
                    className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <Code2
                      className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span>JSON Formatter</span>
                  </Link>
                  <span className="font-mono text-[11px] font-medium text-[var(--success)]">
                    valid
                  </span>
                </div>

                <div className="relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleCopyJson();
                    }}
                    className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]"
                  >
                    {copiedJson ? (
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

                  <pre className="overflow-x-auto pr-16 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    <code>{SAMPLE_SNIPPET}</code>
                  </pre>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {["Beautify", "Minify", "Validate"].map((mode) => (
                  <span
                    key={mode}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                  >
                    {mode}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Right Middle Left (3 cols): QR Code */}
          {inCategory("utilities") && (
            <section
              onClick={() => {
                recordRecent("link-to-qr-generator");
                router.push("/link-to-qr-generator");
              }}
              className="bento-card flex cursor-pointer flex-col justify-between p-4 md:col-span-3 lg:col-span-3"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <Link
                  href="/link-to-qr-generator"
                  onClick={(e) => {
                    e.stopPropagation();
                    recordRecent("link-to-qr-generator");
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  <LayoutGrid
                    className="h-3.5 w-3.5 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <span>QR Code</span>
                </Link>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  112 px
                </span>
              </div>

              <div className="my-1 flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--output-paper)] p-2.5 shadow-xs">
                <canvas ref={setQrCanvasEl} className="block h-24 w-24" />
              </div>

              <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
                <input
                  id="bento-qr-url"
                  type="text"
                  value={qrUrl}
                  onChange={(e) => setQrUrl(e.target.value)}
                  aria-label="QR destination URL"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
                />
              </div>
            </section>
          )}

          {/* Right Middle Right (3 cols): Color Picker */}
          {inCategory("design") && (
            <section
              onClick={() => {
                recordRecent("color-picker");
                router.push("/color-picker");
              }}
              className="bento-card flex cursor-pointer flex-col justify-between p-4 md:col-span-3 lg:col-span-3"
            >
              <div className="mb-2.5 flex items-center justify-between">
                <Link
                  href="/color-picker"
                  onClick={(e) => {
                    e.stopPropagation();
                    recordRecent("color-picker");
                  }}
                  className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                >
                  <Palette
                    className="h-3.5 w-3.5 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <span>Color Picker</span>
                </Link>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  HEX
                </span>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="relative flex h-24 w-full items-end rounded-xl p-2.5"
                style={{ backgroundColor: colorHex }}
              >
                <label className="cursor-pointer rounded-full bg-[var(--output-paper)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--output-ink)] shadow-xs">
                  {colorHex.toUpperCase()}
                  <input
                    type="color"
                    value={colorHex}
                    onChange={(e) => setColorHex(e.target.value)}
                    aria-label="Pick color"
                    className="sr-only"
                  />
                </label>
              </div>

              <div
                className="mt-2.5 flex items-center gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColorHex(swatch)}
                    aria-label={`Select color ${swatch}`}
                    className="h-4 flex-1 rounded-md border border-[var(--border-subtle)] transition-transform hover:scale-105"
                    style={{ backgroundColor: swatch }}
                  />
                ))}
              </div>

              <div className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">
                {hexToRgbString(colorHex)}
              </div>
            </section>
          )}

          {/* Bottom Row Left (5 cols): Image Converter */}
          {inCategory("image") && (
            <section
              onClick={() => {
                recordRecent("image-converter");
                router.push("/image-converter");
              }}
              className={`bento-card flex cursor-pointer flex-col justify-between p-4 md:col-span-6 ${isFiltered ? "lg:col-span-6" : "lg:col-span-5"}`}
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <Link
                    href="/image-converter"
                    onClick={(e) => {
                      e.stopPropagation();
                      recordRecent("image-converter");
                    }}
                    className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <Scissors
                      className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span>Image Converter</span>
                  </Link>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    PNG to WebP
                  </span>
                </div>

                {/* Split Before / After Preview */}
                <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)]">
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-[var(--bg-canvas)]"
                    style={{
                      backgroundImage:
                        "linear-gradient(45deg, var(--border-subtle) 25%, transparent 25%), linear-gradient(-45deg, var(--border-subtle) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--border-subtle) 75%), linear-gradient(-45deg, transparent 75%, var(--border-subtle) 75%)",
                      backgroundSize: "14px 14px",
                      backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0",
                    }}
                  >
                    <div className="h-14 w-14 rounded-full bg-[var(--tone-data)] shadow" />
                  </div>

                  <div
                    className="absolute inset-y-0 left-0 overflow-hidden"
                    style={{
                      width: `${splitPos}%`,
                      background:
                        "linear-gradient(135deg, color-mix(in srgb, var(--tone-business) 24%, var(--bg-card)), color-mix(in srgb, var(--tone-image) 24%, var(--bg-card)))",
                    }}
                  >
                    <div className="flex h-full w-full items-center justify-center">
                      <div className="h-14 w-14 rounded-full bg-[var(--tone-data)]" />
                    </div>
                  </div>

                  <div
                    className="absolute inset-y-0 w-0.5 bg-[var(--text-primary)]"
                    style={{ left: `${splitPos}%` }}
                  />
                </div>
              </div>

              <div
                className="mt-3 flex items-center justify-between text-[11px]"
                onClick={(e) => e.stopPropagation()}
              >
                <span className="text-[var(--text-muted)]">Original · 2.4 MB</span>
                <input
                  type="range"
                  min={20}
                  max={80}
                  value={splitPos}
                  onChange={(e) => setSplitPos(Number(e.target.value))}
                  aria-label="Split comparison slider"
                  className="mx-2 h-1 w-20 cursor-pointer accent-[var(--accent-primary)]"
                />
                <span className="font-medium text-[var(--success)]">
                  Converted · 0.9 MB
                </span>
              </div>
            </section>
          )}

          {/* Bottom Row Middle (4 cols): PDF Compressor */}
          {inCategory("pdf") && (
            <section
              onClick={() => {
                recordRecent("compress-pdf");
                router.push("/compress-pdf");
              }}
              className="bento-card flex cursor-pointer flex-col justify-between p-4 md:col-span-3 lg:col-span-4"
            >
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <Link
                    href="/compress-pdf"
                    onClick={(e) => {
                      e.stopPropagation();
                      recordRecent("compress-pdf");
                    }}
                    className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <FileText
                      className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span>PDF Compressor</span>
                  </Link>
                  <span className="font-mono text-[10px] font-medium text-[var(--success)]">
                    ready
                  </span>
                </div>

                <div className="mb-2 font-mono text-xs text-[var(--text-primary)]">
                  report.pdf
                </div>

                <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)]"
                    style={{ width: "62%" }}
                  />
                </div>

                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[var(--text-muted)] line-through">4.2 MB</span>
                  <span className="font-semibold text-[var(--success)]">
                    1.6 MB
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="mt-4 w-full rounded-xl bg-[var(--accent-primary)] py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-primary-hover)]"
              >
                Compress PDF
              </button>
            </section>
          )}

          {/* Bottom Row Right (3 cols): Lorem Ipsum */}
          {inCategory("text") && (
            <section
              onClick={() => {
                recordRecent("lorem-ipsum-generator");
                router.push("/lorem-ipsum-generator");
              }}
              className={`bento-card flex cursor-pointer flex-col justify-between p-4 md:col-span-3 ${isFiltered ? "lg:col-span-4" : "lg:col-span-3"}`}
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <Link
                    href="/lorem-ipsum-generator"
                    onClick={(e) => {
                      e.stopPropagation();
                      recordRecent("lorem-ipsum-generator");
                    }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)]"
                  >
                    <Type
                      className="h-3.5 w-3.5 text-[var(--text-muted)]"
                      aria-hidden="true"
                    />
                    <span>Lorem Ipsum</span>
                  </Link>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    3 paragraphs
                  </span>
                </div>

                <p className="line-clamp-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {LOREM_SAMPLES[0]}
                </p>
              </div>

              <div className="mt-3" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => void handleCopyLorem()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                >
                  {copiedLorem ? (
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
            </section>
          )}

          {/* Directory cards for filtered categories without a bespoke Bento widget */}
          {isFiltered &&
            directoryTools.map((tool, index) => (
              <Link
                key={tool.slug}
                href={`/${tool.slug}`}
                onClick={() => recordRecent(tool.slug)}
                className={`category-tool-card group bento-card relative flex flex-col justify-between overflow-hidden p-5 ${index === 0 ? "category-tool-featured md:col-span-6 lg:col-span-6 lg:row-span-2" : index % 4 === 2 ? "md:col-span-3 lg:col-span-6" : "md:col-span-3 lg:col-span-3"}`}
              >
                <div>
                  <div className={`category-tool-art ${index === 0 ? "category-tool-art-featured" : ""}`} aria-hidden="true">
                    <span className="category-tool-art-icon">
                      <ToolIcon name={tool.iconName} className={index === 0 ? "h-8 w-8" : "h-5 w-5"} />
                    </span>
                    {index === 0 ? (
                      <span className="category-tool-art-caption">A little more done, in a click</span>
                    ) : (
                      <Sparkles className="category-tool-art-spark h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">{tool.name}</span>
                    {index === 0 && <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">Featured</span>}
                  </div>
                  <p className="max-w-sm text-sm leading-relaxed text-[var(--text-secondary)]">{tool.shortDesc}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs font-medium text-[var(--accent-primary)]">
                  <span>Open tool</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent-soft)] transition-transform group-hover:translate-x-0.5">
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}

          {/* Empty state for categories with no live tools yet */}
          {isFiltered && categoryToolCount === 0 && (
            <section className="bento-card col-span-full flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                No live tools in {CATEGORY_LABELS[activeCategory]} yet
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                More client-side utilities are on the way. Switch back to view all available tools.
              </p>
              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className="mt-4 rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]"
              >
                View all tools
              </button>
            </section>
          )}
        </div>

        {/* 8 Tinted Category Tiles Below Live Tools */}
        <section className="mt-8" aria-labelledby="categories-heading">
          <div className="mb-3 flex items-center justify-between">
            <h2
              id="categories-heading"
              className="text-sm font-semibold tracking-tight text-[var(--text-primary)]"
            >
              Browse by category
            </h2>
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              View all tools
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {CATEGORY_ORDER.map((cat) => {
              const meta = CATEGORY_META[cat];
              const Icon = CATEGORY_ICONS[cat];
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setActiveCategory(isSelected ? "all" : cat)
                  }
                  className={`bento-card flex items-center gap-3 p-3.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)] ${
                    meta.tileClass
                  } ${
                    isSelected
                      ? "ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-canvas)]"
                      : ""
                  }`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.iconBoxClass}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {meta.label}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-secondary)]">
                      {meta.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* All category tools, capped at two rows per category */}
        {!isFiltered && (
          <section className="mt-10" aria-labelledby="category-tools-heading">
            <div className="mb-5">
              <h2
                id="category-tools-heading"
                className="font-display text-lg font-bold tracking-tight text-[var(--text-primary)]"
              >
                Tools by category
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                All tools grouped by category, showing up to two rows at a time.
              </p>
            </div>

            <div className="space-y-8">
              {CATEGORY_ORDER.map((cat) => {
                const meta = CATEGORY_META[cat];
                const Icon = CATEGORY_ICONS[cat];
                const tools = TOOLS.filter((t) => t.category === cat);
                return (
                  <section key={cat} aria-labelledby={`category-tools-${cat}`}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${meta.toneClass} ${meta.iconBoxClass}`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <h3
                          id={`category-tools-${cat}`}
                          className="text-base font-semibold tracking-tight text-[var(--text-primary)]"
                        >
                          {meta.label}
                        </h3>
                        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {tools.length} {tools.length === 1 ? "tool" : "tools"}
                        </span>
                      </div>
                      {tools.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCategory(cat);
                            window.scrollTo({ top: 0 });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                        >
                          <span>View all</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          Coming soon
                        </span>
                      )}
                    </div>

                    {tools.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {tools.slice(0, 8).map((tool, index) => {
                          const rowLimitClass =
                            index >= 6
                              ? "max-lg:hidden"
                              : index >= 4
                                ? "max-sm:hidden"
                                : "";
                          return (
                            <Link
                              key={tool.slug}
                              href={`/${tool.slug}`}
                              onClick={() => recordRecent(tool.slug)}
                              className={`bento-card group flex min-w-0 flex-col justify-between gap-3 p-3.5 ${meta.tileClass} ${rowLimitClass}`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.iconBoxClass}`}
                                >
                                  <ToolIcon
                                    name={tool.iconName}
                                    className="h-4 w-4"
                                  />
                                </span>
                                <ArrowRight
                                  className="mt-1 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]"
                                  aria-hidden="true"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)]">
                                  {tool.name}
                                </div>
                                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                                  {tool.shortDesc}
                                </p>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-xs text-[var(--text-muted)]">
                        No tools in this category yet.
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </section>
        )}

        {/* Minimal Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4 text-[11px] text-[var(--text-muted)]">
          <span>© tooldrop · Free, no sign-up · 100% client-side</span>
          <span>Processed locally in your browser</span>
        </footer>
      </div>

      <SpotlightModal open={spotlightOpen} onClose={() => setSpotlightOpen(false)} />
      <DropAnywhere />
    </div>
  );
}
