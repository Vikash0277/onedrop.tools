"use client";

import { useMemo, useState } from "react";
import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";

interface GradientStop {
  id: number;
  color: string;
  position: number;
}

const DEFAULT_GRADIENT_STOPS: GradientStop[] = [
  { id: 1, color: "#167e62", position: 0 },
  { id: 2, color: "#2563eb", position: 100 },
];

export function CssGradientGenerator() {
  const [type, setType] = useState<"linear" | "radial">("linear");
  const [angle, setAngle] = useState(135);
  const [stops, setStops] = useState<GradientStop[]>(DEFAULT_GRADIENT_STOPS);
  const [nextId, setNextId] = useState(3);

  const gradient = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.position - b.position);
    const list = sorted.map((stop) => `${stop.color} ${stop.position}%`).join(", ");
    return type === "linear"
      ? `linear-gradient(${angle}deg, ${list})`
      : `radial-gradient(circle at center, ${list})`;
  }, [type, angle, stops]);

  const css = `background: ${gradient};`;

  const updateStop = (id: number, patch: Partial<GradientStop>) => {
    setStops((prev) => prev.map((stop) => (stop.id === id ? { ...stop, ...patch } : stop)));
  };

  const addStop = () => {
    const position = Math.round(
      (stops[stops.length - 1]?.position ?? 100) / 2
    );
    setStops((prev) => [
      ...prev,
      { id: nextId, color: "#f59e0b", position: Math.max(0, Math.min(100, position || 50)) },
    ]);
    setNextId((id) => id + 1);
  };

  return (
    <div className="space-y-5">
      <div
        className="flex min-h-56 items-center justify-center rounded-2xl border border-[var(--border-subtle)] p-4 text-center"
        style={{ background: gradient }}
      >
        <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 font-mono text-xs text-[var(--text-primary)]">
          {type === "linear" ? `${angle}° linear gradient` : "radial gradient"}
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div
          role="group"
          aria-label="Gradient type"
          className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
        >
          {(["linear", "radial"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setType(option)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                type === option
                  ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        {type === "linear" && (
          <div className="w-full max-w-xs space-y-1.5">
            <label htmlFor="gradient-angle" className={labelClass}>
              Angle: {angle}°
            </label>
            <input
              id="gradient-angle"
              type="range"
              min={0}
              max={360}
              value={angle}
              onChange={(event) => setAngle(Number(event.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setType("linear");
            setAngle(135);
            setStops(DEFAULT_GRADIENT_STOPS);
            setNextId(3);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>Colour stops</span>
          <button
            type="button"
            onClick={addStop}
            disabled={stops.length >= 6}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add stop</span>
          </button>
        </div>
        {stops.map((stop, index) => (
          <div key={stop.id} className="grid grid-cols-[3rem_1fr_5rem_auto] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
            <input
              type="color"
              value={stop.color}
              onChange={(event) => updateStop(stop.id, { color: event.target.value })}
              aria-label={`Stop ${index + 1} colour`}
              className="h-9 w-full cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent"
            />
            <input
              type="range"
              min={0}
              max={100}
              value={stop.position}
              onChange={(event) => updateStop(stop.id, { position: Number(event.target.value) })}
              aria-label={`Stop ${index + 1} position`}
              className="w-full accent-[var(--accent-primary)]"
            />
            <span className="font-mono text-xs text-[var(--text-secondary)]">{stop.position}%</span>
            <button
              type="button"
              onClick={() => setStops((prev) => prev.filter((item) => item.id !== stop.id))}
              disabled={stops.length <= 2}
              aria-label={`Remove stop ${index + 1}`}
              className="rounded-lg p-2 text-[var(--text-muted)] hover:text-[var(--danger)] disabled:opacity-30"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="gradient-css" className={labelClass}>
            Generated CSS
          </label>
          <ResultActions value={css} fileName="gradient.css" mimeType="text/css" />
        </div>
        <textarea
          id="gradient-css"
          value={css}
          readOnly
          rows={3}
          spellCheck={false}
          className={`${inputClass} leading-relaxed`}
        />
      </div>
    </div>
  );
}

function hexToRgba(hex: string, opacity: number): string {
  const clean = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return `rgba(0, 0, 0, ${opacity})`;
  const red = parseInt(clean.slice(0, 2), 16);
  const green = parseInt(clean.slice(2, 4), 16);
  const blue = parseInt(clean.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

export function BoxShadowGenerator() {
  const [inset, setInset] = useState(false);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(12);
  const [blur, setBlur] = useState(28);
  const [spread, setSpread] = useState(-6);
  const [color, setColor] = useState("#17231c");
  const [opacity, setOpacity] = useState(0.22);

  const shadow = `${inset ? "inset " : ""}${offsetX}px ${offsetY}px ${blur}px ${spread}px ${hexToRgba(color, opacity)}`;
  const css = `box-shadow: ${shadow};`;

  const reset = () => {
    setInset(false);
    setOffsetX(0);
    setOffsetY(12);
    setBlur(28);
    setSpread(-6);
    setColor("#17231c");
    setOpacity(0.22);
  };

  const controls: { id: string; label: string; value: number; set: (value: number) => void; min: number; max: number }[] = [
    { id: "shadow-x", label: "Horizontal offset", value: offsetX, set: setOffsetX, min: -60, max: 60 },
    { id: "shadow-y", label: "Vertical offset", value: offsetY, set: setOffsetY, min: -60, max: 60 },
    { id: "shadow-blur", label: "Blur radius", value: blur, set: setBlur, min: 0, max: 120 },
    { id: "shadow-spread", label: "Spread", value: spread, set: setSpread, min: -40, max: 40 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex min-h-56 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
        <div
          className="flex h-32 w-full max-w-xs items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-mono text-xs text-[var(--text-secondary)]"
          style={{ boxShadow: shadow }}
        >
          Preview box
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {controls.map((control) => (
          <div key={control.id} className="space-y-1.5">
            <label htmlFor={control.id} className={labelClass}>
              {control.label}: {control.value}px
            </label>
            <input
              id={control.id}
              type="range"
              min={control.min}
              max={control.max}
              value={control.value}
              onChange={(event) => control.set(Number(event.target.value))}
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1.5">
          <label htmlFor="shadow-color" className={labelClass}>
            Shadow colour
          </label>
          <input
            id="shadow-color"
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className="h-10 w-20 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
          />
        </div>
        <div className="min-w-48 flex-1 space-y-1.5">
          <label htmlFor="shadow-opacity" className={labelClass}>
            Opacity: {Math.round(opacity * 100)}%
          </label>
          <input
            id="shadow-opacity"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={opacity}
            onChange={(event) => setOpacity(Number(event.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <label className="inline-flex items-center gap-2 pb-2 text-xs font-medium text-[var(--text-secondary)]">
          <input type="checkbox" checked={inset} onChange={(event) => setInset(event.target.checked)} />
          Inset shadow
        </label>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="shadow-css" className={labelClass}>
            Generated CSS
          </label>
          <ResultActions value={css} fileName="box-shadow.css" mimeType="text/css" />
        </div>
        <textarea
          id="shadow-css"
          value={css}
          readOnly
          rows={3}
          spellCheck={false}
          className={`${inputClass} leading-relaxed`}
        />
      </div>
    </div>
  );
}
