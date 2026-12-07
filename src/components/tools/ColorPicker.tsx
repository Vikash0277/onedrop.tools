"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, ArrowRight } from "lucide-react";
import { setPendingText } from "@/lib/pendingInputStore";

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function mixHex(hex: string, target: number, ratio: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const mix = (c: number) =>
    Math.round(c + (target - c) * ratio)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(rgb.r)}${mix(rgb.g)}${mix(rgb.b)}`;
}

export function ColorPicker() {
  const router = useRouter();
  const [hexInput, setHexInput] = useState("#2563eb");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const validHex = useMemo(() => {
    const trimmed = hexInput.trim();
    const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
    return /^#[0-9a-fA-F]{6}$/.test(withHash) ? withHash.toLowerCase() : "#2563eb";
  }, [hexInput]);

  const rgb = useMemo(() => hexToRgb(validHex)!, [validHex]);
  const hsl = useMemo(() => rgbToHsl(rgb.r, rgb.g, rgb.b), [rgb]);

  const formats = [
    { key: "HEX", value: validHex },
    { key: "RGB", value: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` },
    { key: "HSL", value: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)` },
  ];

  const strip = [
    mixHex(validHex, 255, 0.7),
    mixHex(validHex, 255, 0.35),
    validHex,
    mixHex(validHex, 0, 0.35),
    mixHex(validHex, 0, 0.7),
  ];

  const copyValue = async (key: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <input
          type="color"
          aria-label="Color picker"
          value={validHex}
          onChange={(e) => setHexInput(e.target.value)}
          className="h-14 w-20 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
        />

        <div className="flex-1 min-w-[180px]">
          <label
            htmlFor="hex-input"
            className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
          >
            HEX Value
          </label>
          <input
            id="hex-input"
            type="text"
            value={hexInput}
            onChange={(e) => setHexInput(e.target.value)}
            placeholder="#2563eb"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      {/* Live Swatch */}
      <div
        style={{ backgroundColor: validHex }}
        className="h-24 w-full rounded-2xl border border-[var(--border-subtle)] transition-colors"
      />

      {/* 5-step Tints & Shades */}
      <div>
        <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
          Tints & Shades
        </div>
        <div className="grid grid-cols-5 gap-2">
          {strip.map((c, idx) => (
            <button
              key={`${c}-${idx}`}
              type="button"
              onClick={() => setHexInput(c)}
              title={`Use ${c}`}
              className="group flex flex-col items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 transition-colors hover:border-[var(--border-strong)]"
            >
              <span
                style={{ backgroundColor: c }}
                className="h-8 w-full rounded-lg border border-[var(--border-subtle)]"
              />
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                {c}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* One-click Copy Formats */}
      <div className="grid gap-3 sm:grid-cols-3">
        {formats.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => copyValue(f.key, f.value)}
            className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--border-strong)]"
          >
            <div>
              <div className="text-[11px] font-medium text-[var(--text-muted)]">
                {f.key}
              </div>
              <div className="font-mono text-xs text-[var(--text-primary)]">
                {f.value}
              </div>
            </div>
            {copiedKey === f.key ? (
              <Check className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            )}
          </button>
        ))}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            const payload = JSON.stringify(
              {
                hex: validHex,
                rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
                hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
                shades: strip,
              },
              null,
              2
            );
            setPendingText("json-formatter", payload);
            window.dispatchEvent(new CustomEvent("onedrop:pending-input"));
            router.push("/json-formatter");
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-primary)] hover:opacity-90"
        >
          <span>Export Palette to JSON Formatter</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
