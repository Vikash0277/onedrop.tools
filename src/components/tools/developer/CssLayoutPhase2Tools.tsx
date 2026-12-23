"use client";

import { useMemo, useState } from "react";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const cardClass =
  "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

export function BorderRadiusGenerator() {
  const [tl, setTl] = useState(20);
  const [tr, setTr] = useState(20);
  const [br, setBr] = useState(20);
  const [bl, setBl] = useState(20);
  const [linked, setLinked] = useState(true);

  const updateCorner = (corner: "tl" | "tr" | "br" | "bl", value: number) => {
    if (linked) {
      setTl(value);
      setTr(value);
      setBr(value);
      setBl(value);
      return;
    }
    if (corner === "tl") setTl(value);
    else if (corner === "tr") setTr(value);
    else if (corner === "br") setBr(value);
    else setBl(value);
  };

  const radiusValue = `${tl}px ${tr}px ${br}px ${bl}px`;
  const css = `border-radius: ${radiusValue};`;

  return (
    <div className="space-y-4">
      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <input
          type="checkbox"
          checked={linked}
          onChange={(e) => setLinked(e.target.checked)}
        />
        <span>Link all four corners</span>
      </label>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Top left", "tl", tl],
          ["Top right", "tr", tr],
          ["Bottom right", "br", br],
          ["Bottom left", "bl", bl],
        ].map(([label, key, val]) => (
          <div key={String(key)} className="space-y-1.5">
            <label htmlFor={`br-${key}`} className={labelClass}>
              {label}: {val}px
            </label>
            <input
              id={`br-${key}`}
              type="range"
              min={0}
              max={120}
              value={Number(val)}
              onChange={(e) =>
                updateCorner(key as "tl" | "tr" | "br" | "bl", Number(e.target.value))
              }
              className="w-full accent-[var(--accent-primary)]"
            />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={`${cardClass} flex min-h-48 items-center justify-center`}>
          <div
            className="h-32 w-48 border-2 border-[var(--accent-primary)] bg-[var(--accent-soft)]"
            style={{ borderRadius: radiusValue }}
          />
        </div>
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>CSS output</span>
            <ResultActions value={css} fileName="border-radius.css" mimeType="text/css" />
          </div>
          <pre className="mt-3 font-mono text-sm text-[var(--text-primary)]">{css}</pre>
        </div>
      </div>
    </div>
  );
}

export function FlexboxGenerator() {
  const [direction, setDirection] = useState<"row" | "column">("row");
  const [justify, setJustify] = useState("space-between");
  const [align, setAlign] = useState("center");
  const [wrap, setWrap] = useState<"nowrap" | "wrap">("wrap");
  const [gap, setGap] = useState(12);

  const css = useMemo(
    () =>
      [
        ".flex-container {",
        "  display: flex;",
        `  flex-direction: ${direction};`,
        `  justify-content: ${justify};`,
        `  align-items: ${align};`,
        `  flex-wrap: ${wrap};`,
        `  gap: ${gap}px;`,
        "}",
      ].join("\n"),
    [direction, justify, align, wrap, gap]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-5">
        <div className="space-y-1.5">
          <label htmlFor="flex-dir" className={labelClass}>
            Direction
          </label>
          <select
            id="flex-dir"
            value={direction}
            onChange={(e) => setDirection(e.target.value as "row" | "column")}
            className={selectClass}
          >
            <option value="row">row</option>
            <option value="column">column</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="flex-jc" className={labelClass}>
            justify-content
          </label>
          <select
            id="flex-jc"
            value={justify}
            onChange={(e) => setJustify(e.target.value)}
            className={selectClass}
          >
            <option value="flex-start">flex-start</option>
            <option value="center">center</option>
            <option value="flex-end">flex-end</option>
            <option value="space-between">space-between</option>
            <option value="space-around">space-around</option>
            <option value="space-evenly">space-evenly</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="flex-ai" className={labelClass}>
            align-items
          </label>
          <select
            id="flex-ai"
            value={align}
            onChange={(e) => setAlign(e.target.value)}
            className={selectClass}
          >
            <option value="stretch">stretch</option>
            <option value="flex-start">flex-start</option>
            <option value="center">center</option>
            <option value="flex-end">flex-end</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="flex-wrap" className={labelClass}>
            flex-wrap
          </label>
          <select
            id="flex-wrap"
            value={wrap}
            onChange={(e) => setWrap(e.target.value as "nowrap" | "wrap")}
            className={selectClass}
          >
            <option value="nowrap">nowrap</option>
            <option value="wrap">wrap</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="flex-gap" className={labelClass}>
            gap: {gap}px
          </label>
          <input
            id="flex-gap"
            type="range"
            min={0}
            max={40}
            value={gap}
            onChange={(e) => setGap(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className={`${cardClass} min-h-52`}
          style={{
            display: "flex",
            flexDirection: direction,
            justifyContent: justify,
            alignItems: align,
            flexWrap: wrap,
            gap: `${gap}px`,
          }}
        >
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-4 py-3 font-mono text-sm font-semibold text-[var(--text-primary)]"
            >
              Item {item}
            </div>
          ))}
        </div>
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>CSS output</span>
            <ResultActions value={css} fileName="flexbox.css" mimeType="text/css" />
          </div>
          <pre className="mt-3 overflow-x-auto font-mono text-sm text-[var(--text-primary)]">
            {css}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function CssGridGenerator() {
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(2);
  const [gap, setGap] = useState(16);

  const css = useMemo(
    () =>
      [
        ".grid-container {",
        "  display: grid;",
        `  grid-template-columns: repeat(${cols}, minmax(0, 1fr));`,
        `  grid-template-rows: repeat(${rows}, minmax(64px, auto));`,
        `  gap: ${gap}px;`,
        "}",
      ].join("\n"),
    [cols, rows, gap]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="grid-cols" className={labelClass}>
            Columns: {cols}
          </label>
          <input
            id="grid-cols"
            type="range"
            min={1}
            max={6}
            value={cols}
            onChange={(e) => setCols(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="grid-rows" className={labelClass}>
            Rows: {rows}
          </label>
          <input
            id="grid-rows"
            type="range"
            min={1}
            max={6}
            value={rows}
            onChange={(e) => setRows(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="grid-gap" className={labelClass}>
            Gap: {gap}px
          </label>
          <input
            id="grid-gap"
            type="range"
            min={0}
            max={40}
            value={gap}
            onChange={(e) => setGap(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className={cardClass}
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${rows}, minmax(52px, auto))`,
            gap: `${gap}px`,
          }}
        >
          {Array.from({ length: cols * rows }, (_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-center rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] font-mono text-xs font-semibold text-[var(--text-primary)]"
            >
              {idx + 1}
            </div>
          ))}
        </div>
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>CSS output</span>
            <ResultActions value={css} fileName="grid.css" mimeType="text/css" />
          </div>
          <pre className="mt-3 overflow-x-auto font-mono text-sm text-[var(--text-primary)]">
            {css}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function GlassmorphismGenerator() {
  const [blur, setBlur] = useState(14);
  const [opacity, setOpacity] = useState(0.24);
  const [borderOpacity, setBorderOpacity] = useState(0.35);
  const [radius, setRadius] = useState(18);

  const css = useMemo(
    () =>
      [
        ".glass-card {",
        `  background: rgba(255, 255, 255, ${opacity.toFixed(2)});`,
        `  backdrop-filter: blur(${blur}px);`,
        `  -webkit-backdrop-filter: blur(${blur}px);`,
        `  border: 1px solid rgba(255, 255, 255, ${borderOpacity.toFixed(2)});`,
        `  border-radius: ${radius}px;`,
        "}",
      ].join("\n"),
    [blur, opacity, borderOpacity, radius]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <label htmlFor="glass-blur" className={labelClass}>
            Blur: {blur}px
          </label>
          <input
            id="glass-blur"
            type="range"
            min={0}
            max={32}
            value={blur}
            onChange={(e) => setBlur(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="glass-op" className={labelClass}>
            Fill opacity: {opacity.toFixed(2)}
          </label>
          <input
            id="glass-op"
            type="range"
            min={0.05}
            max={0.7}
            step={0.02}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="glass-border" className={labelClass}>
            Border opacity: {borderOpacity.toFixed(2)}
          </label>
          <input
            id="glass-border"
            type="range"
            min={0.05}
            max={0.8}
            step={0.05}
            value={borderOpacity}
            onChange={(e) => setBorderOpacity(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="glass-rad" className={labelClass}>
            Radius: {radius}px
          </label>
          <input
            id="glass-rad"
            type="range"
            min={0}
            max={40}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="w-full accent-[var(--accent-primary)]"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div
          className={`${cardClass} flex min-h-52 items-center justify-center`}
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, var(--accent-primary), transparent 60%), radial-gradient(circle at 80% 80%, var(--accent-soft), transparent 55%)",
          }}
        >
          <div
            className="px-6 py-5 text-center text-sm font-semibold text-[var(--text-primary)]"
            style={{
              backgroundColor: `color-mix(in srgb, var(--bg-card) ${Math.round(opacity * 100)}%, transparent)`,
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              border: `1px solid color-mix(in srgb, var(--border-strong) ${Math.round(borderOpacity * 100)}%, transparent)`,
              borderRadius: `${radius}px`,
            }}
          >
            Glassmorphism Preview
          </div>
        </div>
        <div className={cardClass}>
          <div className="flex items-center justify-between gap-2">
            <span className={labelClass}>CSS output</span>
            <ResultActions value={css} fileName="glassmorphism.css" mimeType="text/css" />
          </div>
          <pre className="mt-3 overflow-x-auto font-mono text-sm text-[var(--text-primary)]">
            {css}
          </pre>
        </div>
      </div>
    </div>
  );
}
