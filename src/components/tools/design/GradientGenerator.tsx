"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, Download, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  buildGradientCss,
  buildGradientSvg,
  GRADIENT_PRESETS,
  normalizeHexColor,
  type GradientType,
} from "@/lib/engines/gradient";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";

interface StopState {
  id: string;
  color: string;
  position: string;
}

const TYPE_LABELS: Record<GradientType, string> = {
  linear: "Linear",
  radial: "Radial",
  conic: "Conic",
};

function presetCss(preset: (typeof GRADIENT_PRESETS)[number]): string {
  return buildGradientCss(preset.type, preset.angle, preset.stops);
}

function downloadSvg(svg: string) {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "gradient.svg";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function GradientGenerator() {
  const [type, setType] = useState<GradientType>("linear");
  const [angle, setAngle] = useState("");
  const [stops, setStops] = useState<StopState[]>([
    { id: "stop-1", color: "", position: "0" },
    { id: "stop-2", color: "", position: "100" },
  ]);
  const [nextId, setNextId] = useState(3);
  const [error, setError] = useState<string | null>(null);

  const outcome = useMemo(() => {
    const hasAnyColor = stops.some((stop) => stop.color.trim() !== "");
    if (!hasAnyColor) return { css: null, svg: null, error: null as string | null };
    try {
      const numericAngle = angle.trim() === "" ? 0 : Number(angle);
      const parsedStops = stops.map((stop, index) => ({
        color: stop.color,
        position: stop.position.trim() === "" ? index * 100 : Number(stop.position),
      }));
      const css = buildGradientCss(type, numericAngle, parsedStops);
      const svg =
        type === "conic"
          ? null
          : buildGradientSvg(type, numericAngle, parsedStops);
      return { css, svg, error: null as string | null };
    } catch (err) {
      return {
        css: null,
        svg: null,
        error: err instanceof Error ? err.message : "Could not build this gradient.",
      };
    }
  }, [type, angle, stops]);

  const displayError = error ?? outcome.error;

  const applyPreset = (preset: (typeof GRADIENT_PRESETS)[number]) => {
    setType(preset.type);
    setAngle(String(preset.angle));
    setStops(
      preset.stops.map((stop, index) => ({
        id: `stop-${index + 1}`,
        color: stop.color,
        position: String(stop.position),
      }))
    );
    setNextId(preset.stops.length + 1);
    setError(null);
  };

  const updateStop = (id: string, patch: Partial<StopState>) => {
    setStops((prev) => prev.map((stop) => (stop.id === id ? { ...stop, ...patch } : stop)));
    setError(null);
  };

  const addStop = () => {
    if (stops.length >= 6) return;
    const lastPosition = Number(stops[stops.length - 1]?.position ?? 100);
    const position = Number.isFinite(lastPosition) ? Math.min(100, Math.round(lastPosition)) : 50;
    setStops((prev) => [
      ...prev,
      { id: `stop-${nextId}`, color: "", position: String(position) },
    ]);
    setNextId((id) => id + 1);
    setError(null);
  };

  const removeStop = (id: string) => {
    setStops((prev) => (prev.length <= 2 ? prev : prev.filter((stop) => stop.id !== id)));
    setError(null);
  };

  const swapColors = () => {
    setStops((prev) => {
      const colors = prev.map((stop) => stop.color).reverse();
      return prev.map((stop, index) => ({ ...stop, color: colors[index] ?? stop.color }));
    });
    setError(null);
  };

  const reset = () => {
    setType("linear");
    setAngle("");
    setStops([
      { id: "stop-1", color: "", position: "0" },
      { id: "stop-2", color: "", position: "100" },
    ]);
    setNextId(3);
    setError(null);
  };

  const downloadSvgFile = () => {
    if (!outcome.svg) return;
    try {
      downloadSvg(outcome.svg);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not export this SVG.");
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
          Gradient presets
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {GRADIENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className="group overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left transition-colors hover:border-[var(--accent-primary)]"
            >
              <span
                className="block h-14 w-full"
                style={{ background: presetCss(preset) }}
                aria-hidden="true"
              />
              <span className="block px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)]">
                {preset.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-4">
        <div>
          <span className={labelClass}>Gradient type</span>
          <div
            role="group"
            aria-label="Gradient type"
            className="mt-1 inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1"
          >
            {(Object.keys(TYPE_LABELS) as GradientType[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={type === option}
                onClick={() => {
                  setType(option);
                  setError(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  type === option
                    ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {TYPE_LABELS[option]}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full max-w-[10rem] space-y-1.5">
          <label htmlFor="gradient-angle" className={labelClass}>
            Angle (degrees)
          </label>
          <input
            id="gradient-angle"
            type="number"
            step="any"
            value={angle}
            onChange={(event) => {
              setAngle(event.target.value);
              setError(null);
            }}
            placeholder="135"
            className={inputClass}
          />
        </div>

        <button type="button" onClick={swapColors} className={secondaryButton}>
          <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Swap colour order</span>
        </button>
        <button type="button" onClick={reset} className={secondaryButton}>
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>Colour stops (2 to 6)</span>
          <button
            type="button"
            onClick={addStop}
            disabled={stops.length >= 6}
            className={secondaryButton}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add stop</span>
          </button>
        </div>
        {stops.map((stop, index) => {
          const normalized = normalizeHexColor(stop.color);
          return (
            <div
              key={stop.id}
              className="grid gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 sm:grid-cols-[2.5rem_minmax(0,1fr)_7rem_auto] sm:items-center"
            >
              <div
                className="h-9 w-10 rounded-lg border border-[var(--border-subtle)]"
                style={{ backgroundColor: normalized ?? "transparent" }}
                aria-hidden="true"
              />
              <input
                type="text"
                value={stop.color}
                onChange={(event) => updateStop(stop.id, { color: event.target.value })}
                aria-label={`Stop ${index + 1} colour`}
                placeholder="#167e62"
                spellCheck={false}
                className={inputClass}
              />
              <input
                type="number"
                min={0}
                max={100}
                step="any"
                value={stop.position}
                onChange={(event) => updateStop(stop.id, { position: event.target.value })}
                aria-label={`Stop ${index + 1} position`}
                placeholder="0"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => removeStop(stop.id)}
                disabled={stops.length <= 2}
                aria-label={`Remove stop ${index + 1}`}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>

      {displayError && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {displayError}
        </div>
      )}

      {outcome.css ? (
        <>
          <div
            className="flex min-h-64 items-end justify-start rounded-2xl border border-[var(--border-subtle)] p-4"
            style={{ background: outcome.css }}
            role="img"
            aria-label={`${TYPE_LABELS[type]} gradient preview`}
          >
            <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 font-mono text-[11px] text-[var(--text-primary)]">
              {TYPE_LABELS[type]} · {angle.trim() === "" ? "0" : angle}°
            </span>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Generated CSS
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-[var(--text-primary)]">
              {`background: ${outcome.css};\nbackground-color: ${normalizeHexColor(stops[0]?.color ?? "") ?? "transparent"};`}
            </pre>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadSvgFile}
                disabled={!outcome.svg}
                className={primaryButton}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download SVG</span>
              </button>
              {!outcome.svg && (
                <span className="text-xs text-[var(--text-muted)]">
                  SVG export is available for linear and radial gradients.
                </span>
              )}
            </div>
            <ResultActions
              value={`background: ${outcome.css};`}
              fileName="gradient.css"
              mimeType="text/css"
            />
          </div>
        </>
      ) : (
        !displayError && (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-8 text-center">
            <p className="max-w-md text-sm text-[var(--text-secondary)]">
              Pick a preset or enter HEX colours for both stops to preview the gradient and export
              CSS or SVG.
            </p>
          </div>
        )
      )}
    </div>
  );
}
