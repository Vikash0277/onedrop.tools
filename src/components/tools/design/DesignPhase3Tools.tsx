"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Download, RefreshCw, Play, Pause } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import {
  generateTypographyScale,
  findNearestTailwindColors,
  tailwindColorToHex,
  generateCssAnimation,
  getAnimationPresets,
  getFontPairs,
  getFontCssVariables,
  getIconFontReference,
  searchIconFont,
  parseAnyColor,
  type TypographyScaleOptions,
  type AnimationPreset,
  type AnimationOptions,
} from "@/lib/engines/phase6";

// ── Shared style tokens ────────────────────────────────────────────────────
const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function useCopy(resetMs = 1500) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback(async (text: string, key = "default") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), resetMs);
    } catch { /* clipboard unavailable */ }
  }, [resetMs]);
  return { copied, copy };
}

// ── 1. Typography Scale Generator ─────────────────────────────────────────
export function TypographyScaleGenerator() {
  const [baseSize, setBaseSize] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const [steps, setSteps] = useState(6);
  const [stepsBelow, setStepsBelow] = useState(2);
  const [unit, setUnit] = useState<"px" | "rem">("rem");
  const { copied, copy } = useCopy();

  const opts: TypographyScaleOptions = { baseSize, ratio, steps, stepsBelow, unit };
  const scale = useMemo(() => generateTypographyScale(opts), [baseSize, ratio, steps, stepsBelow, unit]); // eslint-disable-line react-hooks/exhaustive-deps

  const cssOutput = useMemo(
    () => `:root {\n${scale.map((s) => `  ${s.cssVar};`).join("\n")}\n}`,
    [scale]
  );

  const RATIOS = [
    { value: 1.067, label: "1.067 — Minor Second" },
    { value: 1.125, label: "1.125 — Major Second" },
    { value: 1.200, label: "1.200 — Minor Third" },
    { value: 1.250, label: "1.250 — Major Third" },
    { value: 1.333, label: "1.333 — Perfect Fourth" },
    { value: 1.414, label: "1.414 — Augmented Fourth" },
    { value: 1.500, label: "1.500 — Perfect Fifth" },
    { value: 1.618, label: "1.618 — Golden Ratio" },
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="ts-base" className={labelClass}>Base size (px)</label>
          <input id="ts-base" type="number" min={8} max={32} value={baseSize}
            onChange={(e) => setBaseSize(Math.max(8, Math.min(32, Number(e.target.value) || 16)))}
            className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ts-ratio" className={labelClass}>Modular ratio</label>
          <select id="ts-ratio" value={ratio}
            onChange={(e) => setRatio(Number(e.target.value))} className={selectClass}>
            {RATIOS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ts-steps" className={labelClass}>Steps above base: {steps}</label>
          <input id="ts-steps" type="range" min={1} max={10} value={steps}
            onChange={(e) => setSteps(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="ts-below" className={labelClass}>Steps below base: {stepsBelow}</label>
          <input id="ts-below" type="range" min={0} max={3} value={stepsBelow}
            onChange={(e) => setStepsBelow(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]" />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-2">
          {(["px", "rem"] as const).map((u) => (
            <button key={u} type="button" onClick={() => setUnit(u)}
              className={`${secondaryButton} ${unit === u ? "border-[var(--accent-primary)] text-[var(--accent-primary)]" : ""}`}>
              {u}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <ResultActions value={cssOutput} fileName="typography-scale.css" mimeType="text/css" />
        </div>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--text-secondary)]">Step</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--text-secondary)]">Preview</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-[var(--text-secondary)]">px</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-[var(--text-secondary)]">rem</th>
              <th className="px-4 py-2.5 text-left text-xs font-medium text-[var(--text-secondary)]">CSS var</th>
              <th className="px-4 py-2.5 text-right text-xs font-medium text-[var(--text-secondary)]">Copy</th>
            </tr>
          </thead>
          <tbody>
            {scale.map((step) => (
              <tr key={step.name} className="border-b border-[var(--border-subtle)] last:border-0">
                <td className="px-4 py-2 font-mono text-xs text-[var(--text-muted)]">{step.name}</td>
                <td className="px-4 py-2">
                  <span style={{ fontSize: Math.min(step.px, 48) }}
                    className="font-semibold text-[var(--text-primary)] leading-none">
                    Aa
                  </span>
                </td>
                <td className="px-4 py-2 text-right font-mono text-xs text-[var(--text-secondary)]">{step.px}</td>
                <td className="px-4 py-2 text-right font-mono text-xs text-[var(--text-secondary)]">{step.rem}</td>
                <td className="px-4 py-2 font-mono text-xs text-[var(--text-primary)]">{step.cssVar};</td>
                <td className="px-4 py-2 text-right">
                  <button type="button" aria-label={`Copy ${step.name} variable`}
                    onClick={() => void copy(`${step.cssVar};`, step.name)}
                    className="rounded-lg p-1 hover:bg-[var(--accent-soft)]">
                    {copied === step.name
                      ? <Check className="size-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                      : <Copy className="size-3.5 text-[var(--text-muted)]" aria-hidden="true" />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={cardClass}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className={labelClass}>CSS output</span>
          <button type="button" onClick={() => void copy(cssOutput, "all")} className={secondaryButton}>
            {copied === "all" ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            {copied === "all" ? "Copied" : "Copy all"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-xl bg-[var(--accent-soft)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
          {cssOutput}
        </pre>
      </div>
    </div>
  );
}

// ── 2. CSS Animation Generator ─────────────────────────────────────────────
export function CssAnimationGenerator() {
  const [preset, setPreset] = useState<AnimationPreset>("fade-in");
  const [duration, setDuration] = useState(0.5);
  const [delay, setDelay] = useState(0);
  const [iterCount, setIterCount] = useState("1");
  const [timing, setTiming] = useState("ease");
  const [fillMode, setFillMode] = useState<AnimationOptions["fillMode"]>("forwards");
  const [selector, setSelector] = useState(".element");
  const [playing, setPlaying] = useState(false);
  const [animKey, setAnimKey] = useState(0);
  const { copied, copy } = useCopy();

  const presets = useMemo(() => getAnimationPresets(), []);
  const groups = useMemo(() => {
    const g: Record<string, typeof presets> = {};
    presets.forEach((p) => { (g[p.group] ??= []).push(p); });
    return g;
  }, [presets]);

  const result = useMemo(() =>
    generateCssAnimation({ preset, duration, delay, iterationCount: iterCount, timingFunction: timing, fillMode, selector }),
    [preset, duration, delay, iterCount, timing, fillMode, selector]
  );

  const replay = () => {
    setPlaying(false);
    setAnimKey((k) => k + 1);
    setTimeout(() => setPlaying(true), 50);
  };

  useEffect(() => { setPlaying(true); }, [preset]);

  const TIMING_OPTIONS = ["ease", "ease-in", "ease-out", "ease-in-out", "linear"];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="anim-preset" className={labelClass}>Animation preset</label>
          <select id="anim-preset" value={preset}
            onChange={(e) => { setPreset(e.target.value as AnimationPreset); setAnimKey((k) => k + 1); }}
            className={selectClass}>
            {Object.entries(groups).map(([group, items]) => (
              <optgroup key={group} label={group}>
                {items.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="anim-dur" className={labelClass}>Duration: {duration}s</label>
          <input id="anim-dur" type="range" min={0.1} max={3} step={0.1} value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="anim-delay" className={labelClass}>Delay: {delay}s</label>
          <input id="anim-delay" type="range" min={0} max={2} step={0.1} value={delay}
            onChange={(e) => setDelay(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="anim-iter" className={labelClass}>Iteration count</label>
          <select id="anim-iter" value={iterCount}
            onChange={(e) => setIterCount(e.target.value)} className={selectClass}>
            {["1", "2", "3", "infinite"].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="anim-timing" className={labelClass}>Timing function</label>
          <select id="anim-timing" value={timing}
            onChange={(e) => setTiming(e.target.value)} className={selectClass}>
            {TIMING_OPTIONS.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="anim-fill" className={labelClass}>Fill mode</label>
          <select id="anim-fill" value={fillMode}
            onChange={(e) => setFillMode(e.target.value as AnimationOptions["fillMode"])}
            className={selectClass}>
            {["none", "forwards", "backwards", "both"].map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="anim-sel" className={labelClass}>Target selector</label>
        <input id="anim-sel" type="text" value={selector}
          onChange={(e) => setSelector(e.target.value)} placeholder=".element"
          className={inputClass} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Live preview */}
        <div className={`${cardClass} flex flex-col items-center gap-4`}>
          <span className={labelClass}>Live preview</span>
          <div className="flex h-40 w-full items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)]">
            <div
              key={animKey}
              style={playing ? {
                animationName: preset,
                animationDuration: `${duration}s`,
                animationDelay: `${delay}s`,
                animationIterationCount: iterCount,
                animationTimingFunction: timing,
                animationFillMode: fillMode,
              } : {}}
            >
              <div className="size-16 rounded-2xl bg-[var(--accent-primary)] opacity-90" />
            </div>
            <style>{result.keyframes}</style>
          </div>
          <button type="button" onClick={replay} className={secondaryButton}>
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Replay
          </button>
        </div>

        {/* CSS output */}
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className={labelClass}>CSS output</span>
            <ResultActions value={result.full} fileName="animation.css" mimeType="text/css" />
          </div>
          <pre className="overflow-x-auto rounded-xl bg-[var(--accent-soft)] p-3 font-mono text-xs leading-relaxed text-[var(--text-primary)]">
            {result.full}
          </pre>
        </div>
      </div>
    </div>
  );
}

// ── 3. Tailwind Color Picker ───────────────────────────────────────────────
export function TailwindColorPicker() {
  const [hex, setHex] = useState("#16a34a");
  const [lookup, setLookup] = useState("");
  const [lookupResult, setLookupResult] = useState<string | null | undefined>(undefined);
  const { copied, copy } = useCopy();

  const isValidHex = /^#[0-9a-fA-F]{6}$/.test(hex);

  const matches = useMemo(() => {
    if (!isValidHex) return [];
    return findNearestTailwindColors(hex, 8);
  }, [hex, isValidHex]);

  const handleLookup = () => {
    const result = tailwindColorToHex(lookup.trim());
    setLookupResult(result);
  };

  return (
    <div className="space-y-5">
      {/* HEX → Tailwind */}
      <div className={cardClass}>
        <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">HEX → Tailwind Color</h2>
        <div className="flex items-center gap-2 mb-4">
          <input type="color" value={isValidHex ? hex : "#16a34a"}
            onChange={(e) => setHex(e.target.value)}
            aria-label="Pick a color"
            className="h-10 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
          <input type="text" value={hex} onChange={(e) => setHex(e.target.value)}
            placeholder="#16a34a" aria-label="HEX color value"
            className={inputClass} />
        </div>

        {!isValidHex && hex.length > 0 && (
          <p role="alert" className="text-xs text-[var(--danger)] mb-3">Enter a valid 6-digit HEX color.</p>
        )}

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {matches.map((m) => (
            <button key={m.name} type="button"
              onClick={() => void copy(m.name, m.name)}
              className={`${cardClass} flex items-center gap-3 text-left hover:border-[var(--border-strong)]`}>
              <span className="size-8 shrink-0 rounded-lg border border-[var(--border-subtle)]"
                style={{ backgroundColor: m.hex }} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]">{m.name}</p>
                <p className="font-mono text-xs text-[var(--text-muted)]">{m.hex}</p>
                <p className="text-xs text-[var(--text-muted)]">{Math.round((1 - m.distance / 441) * 100)}% match</p>
              </div>
              {copied === m.name
                ? <Check className="size-3.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                : <Copy className="size-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>

      {/* Tailwind → HEX */}
      <div className={cardClass}>
        <h2 className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Tailwind Name → HEX</h2>
        <div className="flex gap-2">
          <input type="text" value={lookup} onChange={(e) => { setLookup(e.target.value); setLookupResult(undefined); }}
            onKeyDown={(e) => { if (e.key === "Enter") handleLookup(); }}
            placeholder="blue-500, emerald-700…" aria-label="Tailwind color name"
            className={inputClass} />
          <button type="button" onClick={handleLookup}
            className="shrink-0 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)]">
            Look up
          </button>
        </div>
        {lookupResult === null && (
          <p role="alert" className="mt-2 text-xs text-[var(--danger)]">Color name not found. Try "blue-500" or "emerald-700".</p>
        )}
        {lookupResult && (
          <div className="mt-3 flex items-center gap-3">
            <span className="size-10 rounded-xl border border-[var(--border-subtle)]"
              style={{ backgroundColor: lookupResult }} aria-hidden="true" />
            <span className="font-mono text-sm font-semibold text-[var(--text-primary)]">{lookupResult}</span>
            <button type="button" onClick={() => void copy(lookupResult!, "hex-result")}
              aria-label="Copy hex value" className={secondaryButton}>
              {copied === "hex-result" ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
              Copy
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── 4. Font Pairing Tool ────────────────────────────────────────────────────
export function FontPairingTool() {
  const [styleFilter, setStyleFilter] = useState<string>("all");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [sampleText, setSampleText] = useState("The quick brown fox jumps over the lazy dog.");
  const [headingText, setHeadingText] = useState("Beautiful Typography");
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const { copied, copy } = useCopy();

  const allPairs = useMemo(() => getFontPairs(), []);
  const filtered = useMemo(
    () => styleFilter === "all" ? allPairs : allPairs.filter((p) => p.style === styleFilter),
    [allPairs, styleFilter]
  );
  const pair = filtered[Math.min(selectedIdx, filtered.length - 1)];

  // Load Google Fonts for preview (font CSS only, no data leaves the browser)
  useEffect(() => {
    if (!pair) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = pair.googleFontUrl;
    link.onload = () => setFontsLoaded(true);
    document.head.appendChild(link);
    return () => { document.head.removeChild(link); };
  }, [pair]);

  const cssOutput = pair ? getFontCssVariables(pair) : "";
  const STYLES = ["all", "classic", "modern", "editorial", "humanist", "geometric"] as const;

  if (!pair) return null;

  return (
    <div className="space-y-4">
      {/* Style filter */}
      <div className="flex flex-wrap gap-2">
        {STYLES.map((s) => (
          <button key={s} type="button"
            onClick={() => { setStyleFilter(s); setSelectedIdx(0); }}
            className={`${secondaryButton} capitalize ${styleFilter === s ? "border-[var(--accent-primary)] text-[var(--accent-primary)]" : ""}`}>
            {s}
          </button>
        ))}
      </div>

      {/* Pair grid */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((p, i) => (
          <button key={i} type="button"
            onClick={() => setSelectedIdx(i)}
            className={`${cardClass} text-left hover:border-[var(--border-strong)] transition-colors ${i === selectedIdx ? "border-[var(--accent-primary)]" : ""}`}>
            <p className="text-xs font-semibold text-[var(--text-primary)] truncate"
              style={{ fontFamily: `"${p.heading.family}", ${p.heading.category}` }}>
              {p.heading.family}
            </p>
            <p className="text-xs text-[var(--text-muted)] truncate"
              style={{ fontFamily: `"${p.body.family}", ${p.body.category}` }}>
              {p.body.family}
            </p>
            <span className="mt-1 inline-block rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] text-[var(--accent-primary)] capitalize">
              {p.style}
            </span>
          </button>
        ))}
      </div>

      {/* Live preview */}
      <div className={cardClass}>
        <div className="mb-3 flex flex-wrap gap-2">
          <input type="text" value={headingText} onChange={(e) => setHeadingText(e.target.value)}
            aria-label="Heading preview text"
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            placeholder="Heading text" />
          <input type="text" value={sampleText} onChange={(e) => setSampleText(e.target.value)}
            aria-label="Body preview text"
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            placeholder="Body text" />
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] p-6 space-y-3"
          style={{ opacity: fontsLoaded ? 1 : 0.6, transition: "opacity 0.3s" }}>
          <h3 className="text-3xl font-bold text-[var(--text-primary)]"
            style={{ fontFamily: `"${pair.heading.family}", ${pair.heading.category}`, fontWeight: pair.heading.weight }}>
            {headingText}
          </h3>
          <p className="text-base leading-relaxed text-[var(--text-secondary)]"
            style={{ fontFamily: `"${pair.body.family}", ${pair.body.category}` }}>
            {sampleText}
          </p>
        </div>
        <p className="mt-2 text-xs text-[var(--text-muted)]">{pair.description}</p>
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-[var(--text-muted)]">
            {pair.heading.family} · {pair.body.family}
          </span>
          <div className="ml-auto">
            <ResultActions value={cssOutput} fileName="font-pairing.css" mimeType="text/css" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 5. Icon Font Preview ────────────────────────────────────────────────────
export function IconFontPreview() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [copied, setCopied] = useState<string | null>(null);

  const allIcons = useMemo(() => getIconFontReference(), []);
  const categories = useMemo(() => ["All", ...Array.from(new Set(allIcons.map((i) => i.category)))], [allIcons]);

  const filtered = useMemo(() => {
    const byCat = category === "All" ? allIcons : allIcons.filter((i) => i.category === category);
    return searchIconFont(query, byCat);
  }, [allIcons, query, category]);

  const copyUnicode = async (ic: ReturnType<typeof getIconFontReference>[0]) => {
    try {
      await navigator.clipboard.writeText(`\\u${ic.unicode}`);
      setCopied(ic.unicode);
      window.setTimeout(() => setCopied(null), 1500);
    } catch { /* unavailable */ }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search icons by name or tag…" aria-label="Search icons"
          className="min-w-48 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none" />
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button key={cat} type="button" onClick={() => setCategory(cat)}
            className={`${secondaryButton} ${category === cat ? "border-[var(--accent-primary)] text-[var(--accent-primary)]" : ""}`}>
            {cat}
          </button>
        ))}
      </div>

      <p className="text-xs text-[var(--text-muted)]">
        Showing {filtered.length} of {allIcons.length} icons (Font Awesome 6 Free unicode reference)
      </p>

      <div className="grid gap-2 grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
        {filtered.map((ic) => (
          <button key={ic.unicode} type="button"
            onClick={() => void copyUnicode(ic)}
            title={`${ic.name} · \\u${ic.unicode}`}
            aria-label={`Copy unicode for ${ic.name}`}
            className={`${cardClass} flex flex-col items-center gap-1.5 p-3 hover:border-[var(--accent-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]`}>
            <span className="font-mono text-lg text-[var(--text-secondary)]" aria-hidden="true">
              {String.fromCodePoint(parseInt(ic.unicode, 16))}
            </span>
            <span className="w-full truncate text-center text-[10px] text-[var(--text-muted)]">{ic.name}</span>
            {copied === ic.unicode && (
              <Check className="size-3 text-[var(--accent-primary)]" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="flex min-h-32 items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)]">
          <p className="text-sm text-[var(--text-secondary)]">No icons match your search.</p>
        </div>
      )}

      <div className={cardClass}>
        <p className="text-xs text-[var(--text-secondary)]">
          Click any icon to copy its Unicode escape sequence (<code className="font-mono">&#92;uXXXX</code>).
          Use these codes in CSS <code className="font-mono">content</code> properties or as JavaScript string references.
          Rendering requires Font Awesome or a compatible icon font loaded on the page.
        </p>
      </div>
    </div>
  );
}
