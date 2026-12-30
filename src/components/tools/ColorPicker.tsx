"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  History,
  Pipette,
  Shuffle,
  Trash2,
  X,
} from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  DEFAULT_COLOR_INPUT,
  DEFAULT_PICKER_COLOR,
  buildColorHarmonies,
  buildColorScale,
  buildPaletteExport,
  colorToParam,
  contrastReport,
  getColorFormats,
  paletteToCssVariables,
  paletteToJson,
  paletteToTailwindConfig,
  parseColorInput,
  parseColorParam,
  pickerColorToCss,
  pickerColorToHex,
  pickerColorToOpaqueRgb,
  randomPickerColor,
  type ContrastReport,
  type HarmonyMode,
  type PickerColor,
} from "@/lib/colorPicker";

const STORAGE_RECENT = "tooldrop:color-picker:recent";
const STORAGE_SAVED = "tooldrop:color-picker:saved";
const RECENT_LIMIT = 12;
const SAVED_LIMIT = 24;

const HUE_GRADIENT =
  "linear-gradient(to right, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #8b5cf6, #d946ef, #ef4444)";

const sectionTitle =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]";
const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:opacity-50";
const subtleLinkButton =
  "inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--danger)]";

const HARMONY_GROUPS: { mode: HarmonyMode; label: string }[] = [
  { mode: "complementary", label: "Complementary" },
  { mode: "analogous", label: "Analogous" },
  { mode: "triadic", label: "Triadic" },
];

interface EyeDropperResult {
  sRGBHex: string;
}

interface EyeDropperInstance {
  open(): Promise<EyeDropperResult>;
}

type EyeDropperConstructor = new () => EyeDropperInstance;

interface EyeDropperWindow extends Window {
  EyeDropper?: EyeDropperConstructor;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

async function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to the legacy path.
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

function ContrastBadge({ label, pass }: { label: string; pass: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
        pass
          ? "bg-[var(--success-soft)] text-[var(--success)]"
          : "bg-[var(--danger-soft)] text-[var(--danger)]"
      }`}
    >
      {label}
      <span className="sr-only">{pass ? " passes" : " fails"}</span>
    </span>
  );
}

function ContrastMetrics({ report }: { report: ContrastReport }) {
  const verdict = report.aaa
    ? "AAA"
    : report.aa
      ? "AA"
      : report.aaLarge
        ? "Large text only"
        : "Below AA";
  return (
    <div className="mt-2 flex items-center gap-1.5">
      <ContrastBadge label="AA" pass={report.aa} />
      <ContrastBadge label="AAA" pass={report.aaa} />
      <span className="ml-auto text-[11px] text-[var(--text-muted)]">{verdict}</span>
    </div>
  );
}

function ContrastRow({
  label,
  background,
  report,
}: {
  label: string;
  background: string;
  report: ContrastReport;
}) {
  return (
    <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
          <span className="color-checker h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
            <span
              className="block h-full w-full"
              style={{ backgroundColor: background }}
              aria-hidden="true"
            />
          </span>
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 font-mono text-xs font-semibold text-[var(--text-primary)]">
          {report.ratio.toFixed(2)}:1
        </span>
      </div>
      <ContrastMetrics report={report} />
    </li>
  );
}

function SwatchButton({
  value,
  label,
  onSelect,
  className = "",
}: {
  value: string;
  label: string;
  onSelect: (value: string) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(value)}
      aria-label={label}
      title={value}
      className={`color-checker overflow-hidden rounded-xl border border-[var(--border-subtle)] transition-transform hover:-translate-y-0.5 hover:border-[var(--border-strong)] ${className}`}
    >
      <span
        className="block h-full w-full"
        style={{ backgroundColor: value }}
        aria-hidden="true"
      />
    </button>
  );
}

export function ColorPicker() {
  const [color, setColor] = useState<PickerColor>(DEFAULT_PICKER_COLOR);
  const [inputText, setInputText] = useState(DEFAULT_COLOR_INPUT);
  const [inputError, setInputError] = useState<string | null>(null);
  const [customBg, setCustomBg] = useState("#f59e0b");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copyFailed, setCopyFailed] = useState(false);
  const [supportsEyeDropper, setSupportsEyeDropper] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(null);
  const [urlReady, setUrlReady] = useState(false);

  const [recent, setRecent, recentHydrated] = useLocalStorage<string[]>(STORAGE_RECENT, []);
  const [saved, setSaved, savedHydrated] = useLocalStorage<string[]>(STORAGE_SAVED, []);

  const copyTimerRef = useRef<number | null>(null);
  const squareRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const hex = useMemo(() => pickerColorToHex(color), [color]);
  const formats = useMemo(() => getColorFormats(color), [color]);
  const scale = useMemo(() => buildColorScale(color), [color]);
  const harmonies = useMemo(() => buildColorHarmonies(color), [color]);
  const squareBackground = useMemo(() => pickerColorToCss(color), [color]);
  const opaqueRgb = useMemo(() => pickerColorToOpaqueRgb(color), [color]);

  /* ------------------------------ URL sharing ----------------------------- */
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("color") ?? params.get("c");
      if (raw) {
        const parsed = parseColorParam(raw);
        if (parsed) {
          setColor(parsed);
          setInputText(pickerColorToHex(parsed));
        }
      }
      setUrlReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!urlReady) return;
    const url = new URL(window.location.href);
    const nextParam = colorToParam(color);
    if (url.searchParams.get("color") === nextParam) return;
    url.searchParams.set("color", nextParam);
    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [color, urlReady]);

  /* -------------------------- Feature / storage setup --------------------- */
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setSupportsEyeDropper(
        typeof (window as EyeDropperWindow).EyeDropper === "function"
      );
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    []
  );

  /* ------------------------------- Recents -------------------------------- */
  useEffect(() => {
    if (!recentHydrated) return;
    const timer = window.setTimeout(() => {
      setRecent((prev) => {
        const next = [
          hex,
          ...prev.filter((item) => item.toLowerCase() !== hex.toLowerCase()),
        ].slice(0, RECENT_LIMIT);
        if (next.length === prev.length && next.every((item, i) => item === prev[i])) {
          return prev;
        }
        return next;
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [hex, recentHydrated, setRecent]);

  /* ------------------------------- Helpers -------------------------------- */
  const applyPickerColor = useCallback((next: PickerColor) => {
    setColor(next);
    setInputText(pickerColorToHex(next));
    setInputError(null);
  }, []);

  const applyHex = useCallback(
    (value: string) => {
      const parsed = parseColorInput(value, color.h);
      if (parsed) applyPickerColor(parsed);
    },
    [applyPickerColor, color.h]
  );

  const handleInputChange = (value: string) => {
    setInputText(value);
    setInputError(null);
    const parsed = parseColorInput(value, color.h);
    if (parsed) setColor(parsed);
  };

  const commitInput = () => {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setInputError(null);
      return;
    }
    const parsed = parseColorInput(trimmed, color.h);
    if (!parsed) {
      setInputError(
        "Enter HEX, RGB, HSL or a CSS colour name — for example #2563eb, rgb(37 99 235), hsl(221 83% 53%) or tomato."
      );
      return;
    }
    setInputError(null);
    setColor(parsed);
    setInputText(pickerColorToHex(parsed));
  };

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyText(value);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    if (ok) {
      setCopiedKey(key);
      setCopyFailed(false);
      copyTimerRef.current = window.setTimeout(() => setCopiedKey(null), 1600);
    } else {
      setCopiedKey(null);
      setCopyFailed(true);
    }
  };

  /* ------------------------------ SVG square ------------------------------ */
  const updateSquareFromPointer = (clientX: number, clientY: number) => {
    const rect = squareRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const s = clamp01((clientX - rect.left) / rect.width);
    const v = 1 - clamp01((clientY - rect.top) / rect.height);
    applyPickerColor({ ...color, s, v });
  };

  const handleSquarePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    draggingRef.current = true;
    event.currentTarget.focus();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may fail on older browsers; dragging still works.
    }
    updateSquareFromPointer(event.clientX, event.clientY);
  };

  const handleSquarePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    updateSquareFromPointer(event.clientX, event.clientY);
  };

  const endSquareDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors.
    }
  };

  const handleSquareKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.02;
    let ds = 0;
    let dv = 0;
    switch (event.key) {
      case "ArrowLeft":
        ds = -step;
        break;
      case "ArrowRight":
        ds = step;
        break;
      case "ArrowUp":
        dv = step;
        break;
      case "ArrowDown":
        dv = -step;
        break;
      default:
        return;
    }
    event.preventDefault();
    applyPickerColor({
      ...color,
      s: clamp01(color.s + ds),
      v: clamp01(color.v + dv),
    });
  };

  /* ------------------------------- Actions -------------------------------- */
  const handleRandom = () => {
    applyPickerColor(randomPickerColor());
  };

  const handleEyeDrop = async () => {
    const EyeDropper = (window as EyeDropperWindow).EyeDropper;
    if (!EyeDropper) return;
    try {
      const result = await new EyeDropper().open();
      const parsed = parseColorInput(result.sRGBHex, color.h);
      if (parsed) applyPickerColor(parsed);
    } catch {
      // The user cancelled the eyedropper.
    }
  };

  const isCurrentSaved = saved.some(
    (value) => value.toLowerCase() === hex.toLowerCase()
  );

  const toggleSavedCurrent = () => {
    setSaved((prev) => {
      const exists = prev.some((value) => value.toLowerCase() === hex.toLowerCase());
      if (exists) {
        return prev.filter((value) => value.toLowerCase() !== hex.toLowerCase());
      }
      return [hex, ...prev].slice(0, SAVED_LIMIT);
    });
  };

  const validRecent = useMemo(
    () => recent.filter((value) => parseColorInput(value) !== null),
    [recent]
  );
  const validSaved = useMemo(
    () => saved.filter((value) => parseColorInput(value) !== null),
    [saved]
  );

  /* ------------------------------- Contrast ------------------------------- */
  const customParsed = useMemo(() => parseColorInput(customBg), [customBg]);
  const customColorInputValue = customParsed
    ? pickerColorToHex({ ...customParsed, alpha: 1 })
    : "#f59e0b";
  const whiteReport = contrastReport(color, "#ffffff");
  const blackReport = contrastReport(color, "#000000");
  const customReport = customParsed ? contrastReport(color, customParsed) : null;
  const customBgPreview = customParsed
    ? pickerColorToCss(customParsed)
    : "transparent";

  /* -------------------------------- Export -------------------------------- */
  const handleExport = (kind: "tailwind" | "css" | "json") => {
    const data = buildPaletteExport(color);
    const exportMap = {
      tailwind: {
        fileName: "color-picker.tailwind.config.js",
        mime: "text/javascript;charset=utf-8",
        content: paletteToTailwindConfig(data),
      },
      css: {
        fileName: "color-picker.css",
        mime: "text/css;charset=utf-8",
        content: paletteToCssVariables(data),
      },
      json: {
        fileName: "color-picker.json",
        mime: "application/json;charset=utf-8",
        content: paletteToJson(data),
      },
    } as const;
    const selected = exportMap[kind];
    const blob = new Blob([selected.content], { type: selected.mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = selected.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setLastExport(selected.fileName);
  };

  const formatEntries = [
    { key: "HEX", value: formats.hex },
    { key: "RGB", value: formats.rgb },
    { key: "HSL", value: formats.hsl },
    { key: "OKLCH", value: formats.oklch },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(310px,0.85fr)]">
        {/* --------------------------- Left: picker -------------------------- */}
        <section className="bento-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className={sectionTitle}>Live colour</p>
              <p className="mt-1 break-all font-mono text-xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {formats.hex}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handleRandom} className={secondaryButton}>
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                Random
              </button>
              {supportsEyeDropper && (
                <button
                  type="button"
                  onClick={() => void handleEyeDrop()}
                  className={secondaryButton}
                >
                  <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
                  Pick from screen
                </button>
              )}
              <button
                type="button"
                onClick={toggleSavedCurrent}
                aria-pressed={isCurrentSaved}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                  isCurrentSaved
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {isCurrentSaved ? (
                  <BookmarkCheck className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                ) : (
                  <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isCurrentSaved ? "Saved" : "Save colour"}
              </button>
            </div>
          </div>

          <div className="color-checker mt-4 overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
            <div
              className="h-44 w-full sm:h-56"
              style={{ backgroundColor: squareBackground }}
              role="img"
              aria-label={`Live colour preview: ${formats.hex}`}
            />
          </div>

          <div className="mt-4">
            <label htmlFor="color-picker-input" className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Colour value{" "}
              <span className="font-normal text-[var(--text-muted)]">
                — HEX, RGB, HSL or name
              </span>
            </label>
            <div className="relative">
              <input
                id="color-picker-input"
                type="text"
                value={inputText}
                onChange={(event) => handleInputChange(event.target.value)}
                onBlur={commitInput}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    commitInput();
                  }
                }}
                placeholder="#2563eb, rgb(37 99 235), hsl(221 83% 53%) or tomato"
                spellCheck={false}
                autoComplete="off"
                aria-invalid={Boolean(inputError)}
                aria-describedby={inputError ? "color-input-error" : "color-input-hint"}
                className={`w-full rounded-xl border bg-[var(--bg-canvas)] px-3.5 py-2.5 pr-12 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] ${
                  inputError ? "border-[var(--danger)]" : "border-[var(--border-subtle)]"
                }`}
              />
              <span
                className="color-checker pointer-events-none absolute right-3 top-1/2 h-6 w-6 -translate-y-1/2 overflow-hidden rounded-lg border border-[var(--border-subtle)]"
                aria-hidden="true"
              >
                <span className="block h-full w-full" style={{ backgroundColor: squareBackground }} />
              </span>
            </div>
            {inputError ? (
              <p id="color-input-error" role="alert" className="mt-1.5 text-xs text-[var(--danger)]">
                {inputError}
              </p>
            ) : (
              <p id="color-input-hint" className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                Accepts HEX, rgb(), hsl() and CSS named colours. Press Enter to apply.
              </p>
            )}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,240px)_minmax(0,1fr)] sm:items-start">
            <div className="space-y-2">
              <div
                ref={squareRef}
                role="slider"
                tabIndex={0}
                aria-label="Saturation and brightness"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(color.s * 100)}
                aria-valuetext={`Saturation ${Math.round(color.s * 100)}%, brightness ${Math.round(
                  color.v * 100
                )}%. Use arrow keys to adjust.`}
                onPointerDown={handleSquarePointerDown}
                onPointerMove={handleSquarePointerMove}
                onPointerUp={endSquareDrag}
                onPointerCancel={endSquareDrag}
                onLostPointerCapture={() => {
                  draggingRef.current = false;
                }}
                onKeyDown={handleSquareKeyDown}
                className="relative aspect-square w-full max-w-[280px] cursor-crosshair touch-none overflow-hidden rounded-2xl border border-[var(--border-strong)] sm:max-w-none"
                style={{
                  backgroundColor: `hsl(${Math.round(color.h)} 100% 50%)`,
                  backgroundImage:
                    "linear-gradient(to top, rgb(0 0 0), transparent), linear-gradient(to right, rgb(255 255 255), transparent)",
                }}
              >
                <span
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--bg-card)] shadow-[0_0_0_2px_var(--text-primary)]"
                  style={{
                    left: `${color.s * 100}%`,
                    top: `${(1 - color.v) * 100}%`,
                  }}
                  aria-hidden="true"
                />
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                Drag the square, or focus it and use arrow keys: ← → saturation, ↑ ↓ brightness.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="color-hue" className="text-xs font-medium text-[var(--text-secondary)]">
                    Hue
                  </label>
                  <span className="font-mono text-xs text-[var(--text-primary)]">
                    {Math.round(color.h)}°
                  </span>
                </div>
                <input
                  id="color-hue"
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={Math.round(color.h)}
                  aria-label="Hue"
                  aria-valuetext={`${Math.round(color.h)} degrees`}
                  onChange={(event) =>
                    applyPickerColor({ ...color, h: Number(event.target.value) })
                  }
                  className="color-range"
                  style={{ "--color-range-track": HUE_GRADIENT } as CSSProperties}
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label htmlFor="color-alpha" className="text-xs font-medium text-[var(--text-secondary)]">
                    Alpha
                  </label>
                  <span className="font-mono text-xs text-[var(--text-primary)]">
                    {Math.round(color.alpha * 100)}%
                  </span>
                </div>
                <div className="color-checker rounded-full">
                  <input
                    id="color-alpha"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(color.alpha * 100)}
                    aria-label="Alpha"
                    aria-valuetext={`${Math.round(color.alpha * 100)}%`}
                    onChange={(event) =>
                      applyPickerColor({
                        ...color,
                        alpha: Number(event.target.value) / 100,
                      })
                    }
                    className="color-range block"
                    style={
                      {
                        "--color-range-track": `linear-gradient(to right, transparent, ${opaqueRgb})`,
                      } as CSSProperties
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                  Saturation{" "}
                  <strong className="font-mono font-semibold text-[var(--text-primary)]">
                    {Math.round(color.s * 100)}%
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                  Brightness{" "}
                  <strong className="font-mono font-semibold text-[var(--text-primary)]">
                    {Math.round(color.v * 100)}%
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------- Right: formats & contrast ------------------ */}
        <div className="grid content-start gap-4">
          <section className="bento-card p-4 sm:p-5" aria-labelledby="color-formats-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="color-formats-heading" className={sectionTitle}>
                Formats
              </h2>
              <span
                role="status"
                aria-live="polite"
                className={`text-[11px] ${
                  copyFailed
                    ? "text-[var(--danger)]"
                    : copiedKey
                      ? "text-[var(--success)]"
                      : "text-[var(--text-muted)]"
                }`}
              >
                {copyFailed
                  ? "Copy failed"
                  : copiedKey
                    ? `Copied ${copiedKey}`
                    : "Click to copy"}
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {formatEntries.map((entry) => {
                const copied = copiedKey === entry.key;
                return (
                  <li key={entry.key}>
                    <button
                      type="button"
                      onClick={() => void handleCopy(entry.key, entry.value)}
                      title={`Copy ${entry.key}`}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)]"
                    >
                      <span className="min-w-0">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {entry.key}
                        </span>
                        <span className="mt-0.5 block break-all font-mono text-xs text-[var(--text-primary)] sm:text-sm">
                          {entry.value}
                        </span>
                      </span>
                      {copied ? (
                        <Check className="h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="bento-card p-4 sm:p-5" aria-labelledby="color-contrast-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="color-contrast-heading" className={sectionTitle}>
                WCAG contrast
              </h2>
              <span className="text-[11px] text-[var(--text-muted)]">AA 4.5 · AAA 7</span>
            </div>
            <ul className="mt-3 space-y-2">
              <ContrastRow label="Against white" background="#ffffff" report={whiteReport} />
              <ContrastRow label="Against black" background="#000000" report={blackReport} />
              <li className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="contrast-custom-bg" className="text-xs font-medium text-[var(--text-primary)]">
                    Against custom colour
                  </label>
                  <span className="color-checker relative h-7 w-7 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)]">
                    <input
                      type="color"
                      aria-label="Pick a custom comparison colour"
                      value={customColorInputValue}
                      onChange={(event) => setCustomBg(event.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 block"
                      style={{ backgroundColor: customBgPreview }}
                      aria-hidden="true"
                    />
                  </span>
                </div>
                <input
                  id="contrast-custom-bg"
                  type="text"
                  value={customBg}
                  onChange={(event) => setCustomBg(event.target.value)}
                  onBlur={() => {
                    if (customParsed) setCustomBg(pickerColorToHex({ ...customParsed, alpha: 1 }));
                  }}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={!customParsed}
                  aria-describedby={!customParsed ? "contrast-custom-error" : undefined}
                  placeholder="#f59e0b"
                  className={`mt-2 w-full rounded-lg border bg-[var(--bg-card)] px-2.5 py-1.5 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] ${
                    customParsed ? "border-[var(--border-subtle)]" : "border-[var(--danger)]"
                  }`}
                />
                {customParsed && customReport ? (
                  <>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Background {pickerColorToHex({ ...customParsed, alpha: 1 })}
                      </span>
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {customReport.ratio.toFixed(2)}:1
                      </span>
                    </div>
                    <ContrastMetrics report={customReport} />
                  </>
                ) : (
                  <p id="contrast-custom-error" role="alert" className="mt-1.5 text-xs text-[var(--danger)]">
                    Enter a valid colour to measure contrast.
                  </p>
                )}
              </li>
            </ul>
          </section>
        </div>
      </div>

      {/* ------------------------------- Scale -------------------------------- */}
      <section className="bento-card p-4 sm:p-5" aria-labelledby="color-scale-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="color-scale-heading" className={sectionTitle}>
            50–950 scale
          </h2>
          <span className="text-[11px] text-[var(--text-muted)]">
            Generated from your colour — click a shade to use it
          </span>
        </div>
        <div className="mt-3 grid grid-cols-11 gap-1 sm:gap-2">
          {scale.map((entry) => (
            <button
              key={entry.stop}
              type="button"
              onClick={() => applyHex(entry.hex)}
              title={`${entry.stop} · ${entry.hex}`}
              aria-label={`Use shade ${entry.stop}, ${entry.hex}`}
              className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl p-0.5 transition-transform hover:-translate-y-0.5"
            >
              <span
                className="block h-12 w-full rounded-lg border border-[var(--border-subtle)] sm:h-16"
                style={{ backgroundColor: entry.hex }}
                aria-hidden="true"
              />
              <span className="font-mono text-[10px] text-[var(--text-muted)] group-hover:text-[var(--text-primary)]">
                {entry.stop}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* ------------------- Harmonies, history and export ------------------- */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <section className="bento-card p-4 sm:p-5" aria-labelledby="color-harmonies-heading">
          <div className="flex items-center justify-between gap-2">
            <h2 id="color-harmonies-heading" className={sectionTitle}>
              Harmonies
            </h2>
            <span className="text-[11px] text-[var(--text-muted)]">Click to apply</span>
          </div>
          <div className="mt-3 space-y-4">
            {HARMONY_GROUPS.map((group) => (
              <div key={group.mode}>
                <h3 className="text-xs font-medium text-[var(--text-secondary)]">
                  {group.label}
                </h3>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {harmonies[group.mode].map((harmonyHex, index) => (
                    <button
                      key={`${group.mode}-${harmonyHex}-${index}`}
                      type="button"
                      onClick={() => applyHex(harmonyHex)}
                      title={harmonyHex}
                      aria-label={`Use ${group.label.toLowerCase()} colour ${harmonyHex}`}
                      className="group min-w-0 text-left"
                    >
                      <span
                        className="block h-9 w-full rounded-lg border border-[var(--border-subtle)] transition-transform group-hover:-translate-y-0.5"
                        style={{ backgroundColor: harmonyHex }}
                        aria-hidden="true"
                      />
                      <span className="mt-1 block truncate font-mono text-[10px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                        {harmonyHex}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bento-card p-4 sm:p-5" aria-labelledby="color-history-heading">
          <div className="flex items-center justify-between gap-2">
            <h2 id="color-history-heading" className={sectionTitle}>
              History
            </h2>
            <History className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
          </div>

          <div className="mt-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[var(--text-secondary)]">Recent</h3>
              {validRecent.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRecent([])}
                  className={subtleLinkButton}
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
            {validRecent.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {validRecent.map((value) => (
                  <SwatchButton
                    key={`recent-${value}`}
                    value={value}
                    label={`Use recent colour ${value}`}
                    onSelect={applyHex}
                    className="h-9 w-9"
                  />
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Colours you pick are remembered here automatically.
              </p>
            )}
          </div>

          <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-[var(--text-secondary)]">Saved</h3>
              {validSaved.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSaved([])}
                  className={subtleLinkButton}
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Clear
                </button>
              )}
            </div>
            {validSaved.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2.5">
                {validSaved.map((value) => (
                  <div key={`saved-${value}`} className="relative">
                    <SwatchButton
                      value={value}
                      label={`Use saved colour ${value}`}
                      onSelect={applyHex}
                      className="h-9 w-9"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setSaved((prev) =>
                          prev.filter((item) => item.toLowerCase() !== value.toLowerCase())
                        )
                      }
                      aria-label={`Remove saved colour ${value}`}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:text-[var(--danger)]"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                {savedHydrated
                  ? "Use “Save colour” to keep favourites in this browser."
                  : "Loading saved colours…"}
              </p>
            )}
          </div>
        </section>

        <section
          className="bento-card p-4 sm:p-5 md:col-span-2 xl:col-span-1"
          aria-labelledby="color-export-heading"
        >
          <h2 id="color-export-heading" className={sectionTitle}>
            Export palette
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            Download the 50–950 scale and base colour as ready-to-paste theme code.
          </p>
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleExport("tailwind")}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-card-hover)]"
            >
              <span className="flex items-center gap-2">
                <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                Tailwind config
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">.js</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport("css")}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-card-hover)]"
            >
              <span className="flex items-center gap-2">
                <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                CSS variables
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">.css</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport("json")}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-left text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)] hover:bg-[var(--bg-card-hover)]"
            >
              <span className="flex items-center gap-2">
                <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                JSON palette
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">.json</span>
            </button>
          </div>
          <p role="status" aria-live="polite" className="mt-2 min-h-[1rem] text-[11px] text-[var(--success)]">
            {lastExport ? `Downloaded ${lastExport}` : ""}
          </p>
        </section>
      </div>
    </div>
  );
}
