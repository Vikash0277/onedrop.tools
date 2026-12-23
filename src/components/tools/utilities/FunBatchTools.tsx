"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy, Play, RotateCcw, Sparkles, Trophy } from "lucide-react";
import {
  flipCoin,
  parseNameList,
  pickRandom,
  rollDice,
  type CoinSide,
  type DiceRollResult,
} from "@/lib/engines/random";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";

function ErrorAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
    >
      {message}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Random Name Picker                                                  */
/* ------------------------------------------------------------------ */

const DEFAULT_NAMES = `Aarav
Diya
Kabir
Meera
Rohan
Saanvi
Vivaan
Zoya`;

export function RandomNamePicker() {
  const [input, setInput] = useState(DEFAULT_NAMES);
  const [picked, setPicked] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const names = useMemo(() => parseNameList(input), [input]);

  const pick = () => {
    try {
      const winner = pickRandom(names);
      setPicked(winner);
      setHistory((prev) => [winner, ...prev].slice(0, 8));
      setError(null);
    } catch (err) {
      setPicked(null);
      setError(err instanceof Error ? err.message : "Add at least one name.");
    }
  };

  const reset = () => {
    setInput(DEFAULT_NAMES);
    setPicked(null);
    setHistory([]);
    setError(null);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
        <div>
          <label htmlFor="name-picker-list" className={labelClass}>
            Names or entries (one per line or comma separated)
          </label>
          <textarea
            id="name-picker-list"
            rows={7}
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              setPicked(null);
            }}
            placeholder={"Alice\nBob\nCharlie"}
            className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)]"
          />
        </div>

        <div className="flex flex-col gap-2 sm:justify-end">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]">
            <span className="font-mono text-base font-semibold text-[var(--text-primary)]">
              {names.length}
            </span>{" "}
            {names.length === 1 ? "entry" : "entries"} ready
          </div>
          <button type="button" onClick={pick} className={primaryButton}>
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Pick a random name
          </button>
          <button
            type="button"
            onClick={() => {
              setPicked(null);
              setError(null);
            }}
            disabled={names.length === 0}
            className={secondaryButton}
          >
            Clear winner
          </button>
        </div>
      </div>

      {error && <ErrorAlert message={error} />}

      {picked && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] p-5 text-center"
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            Selected
          </div>
          <div className="mt-1 break-words text-2xl font-semibold text-[var(--text-primary)]">
            {picked}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setPicked(null)}
          className={secondaryButton}
          disabled={!picked}
        >
          Pick again
        </button>
        <button type="button" onClick={reset} className={secondaryButton}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset list
        </button>
      </div>

      {history.length > 0 && (
        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Recent picks
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {history.map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-secondary)]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)]">
        Picking uses your browser&apos;s random number generator. Duplicate entries
        are kept, so remove any names you do not want in the draw.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Wheel Spinner                                                       */
/* ------------------------------------------------------------------ */

const DEFAULT_WHEEL = `Pizza
Burger
Sushi
Tacos
Salad
Pasta`;

function polarToCartesian(radius: number, degrees: number) {
  const radians = (degrees * Math.PI) / 180;
  return {
    x: 100 + radius * Math.cos(radians),
    y: 100 + radius * Math.sin(radians),
  };
}

function wheelSegmentPath(startDeg: number, endDeg: number): string {
  const start = polarToCartesian(90, startDeg);
  const end = polarToCartesian(90, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M 100 100 L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A 90 90 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

export function WheelSpinner() {
  const [input, setInput] = useState(DEFAULT_WHEEL);
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const items = useMemo(() => parseNameList(input), [input]);
  const segAngle = items.length > 0 ? 360 / items.length : 360;

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const spin = () => {
    if (spinning || items.length < 2) return;
    setSelected(null);
    const index = Math.floor(Math.random() * items.length);
    const targetMod = (-(index + 0.5) * segAngle % 360 + 360) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (targetMod - currentMod + 360) % 360;
    const nextRotation = rotation + 360 * 5 + delta;
    setRotation(nextRotation);
    setSpinning(true);
    timerRef.current = window.setTimeout(() => {
      setSelected(items[index]);
      setSpinning(false);
    }, 3300);
  };

  const reset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setSpinning(false);
    setRotation(0);
    setSelected(null);
    setInput(DEFAULT_WHEEL);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-4">
        <div>
          <label htmlFor="wheel-items" className={labelClass}>
            Wheel options (one per line)
          </label>
          <textarea
            id="wheel-items"
            rows={9}
            value={input}
            disabled={spinning}
            onChange={(event) => {
              setInput(event.target.value);
              setRotation(0);
              setSelected(null);
            }}
            placeholder={"Option 1\nOption 2\nOption 3"}
            className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] disabled:opacity-60"
          />
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {items.length} {items.length === 1 ? "segment" : "segments"} · add at
            least 2 options to spin
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={spin}
            disabled={spinning || items.length < 2}
            className={primaryButton}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {spinning ? "Spinning…" : "Spin the wheel"}
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={spinning}
            className={secondaryButton}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset wheel
          </button>
        </div>

        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border p-4 ${
            selected
              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
              : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent-primary)]">
            {selected ? "Winner" : "Ready"}
          </div>
          <div className="mt-1 flex items-center gap-2 text-xl font-semibold text-[var(--text-primary)]">
            {selected ? (
              <>
                <Trophy className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                <span className="break-words">{selected}</span>
              </>
            ) : (
              <span className="text-sm font-normal text-[var(--text-secondary)]">
                {spinning
                  ? "The wheel is deciding…"
                  : "Press Spin the wheel to choose an option."}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-3">
        <div className="relative w-full max-w-[300px]">
          <svg
            viewBox="0 0 200 200"
            role="img"
            aria-label="Spin wheel with options"
            className="w-full drop-shadow-sm"
          >
            <g
              style={{
                transform: `rotate(${rotation}deg)`,
                transformOrigin: "100px 100px",
                transition: spinning
                  ? "transform 3.2s cubic-bezier(0.16, 0.84, 0.24, 1)"
                  : "none",
              }}
            >
              {items.length === 1 ? (
                <>
                  <circle cx={100} cy={100} r={90} fill="hsl(160 55% 45%)" />
                  <text
                    x={100}
                    y={100}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={10}
                    fill="#ffffff"
                  >
                    {items[0].slice(0, 14)}
                  </text>
                </>
              ) : (
                items.map((item, index) => {
                  const start = -90 + index * segAngle;
                  const end = start + segAngle;
                  const hue = (index * 137.508) % 360;
                  const mid = start + segAngle / 2;
                  const labelPoint = polarToCartesian(58, mid);
                  const label = item.length > 12 ? `${item.slice(0, 11)}…` : item;
                  return (
                    <g key={`${item}-${index}`}>
                      <path
                        d={wheelSegmentPath(start, end)}
                        fill={`hsl(${hue} 55% 46%)`}
                        stroke="var(--bg-card)"
                        strokeWidth={1}
                      />
                      <text
                        x={labelPoint.x}
                        y={labelPoint.y}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize={items.length > 8 ? 6.5 : 8}
                        fontWeight={600}
                        fill="#ffffff"
                        transform={`rotate(${mid + 90}, ${labelPoint.x}, ${labelPoint.y})`}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })
              )}
            </g>
            <circle
              cx={100}
              cy={100}
              r={10}
              fill="var(--bg-card)"
              stroke="var(--accent-primary)"
              strokeWidth={2}
            />
          </svg>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="absolute left-1/2 top-[-2px] h-6 w-6 -translate-x-1/2"
          >
            <path d="M4 3 L20 3 L12 18 Z" fill="var(--accent-primary)" />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Coin Flip                                                           */
/* ------------------------------------------------------------------ */

export function CoinFlip() {
  const [result, setResult] = useState<CoinSide | null>(null);
  const [flipping, setFlipping] = useState(false);
  const [history, setHistory] = useState<CoinSide[]>([]);
  const [stats, setStats] = useState({ heads: 0, tails: 0 });
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const flip = () => {
    if (flipping) return;
    setFlipping(true);
    setResult(null);
    setCopied(false);
    timerRef.current = window.setTimeout(() => {
      const next = flipCoin();
      setResult(next);
      setFlipping(false);
      setHistory((prev) => [next, ...prev].slice(0, 12));
      setStats((prev) => ({
        heads: prev.heads + (next === "Heads" ? 1 : 0),
        tails: prev.tails + (next === "Tails" ? 1 : 0),
      }));
    }, 650);
  };

  const reset = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setResult(null);
    setFlipping(false);
    setHistory([]);
    setStats({ heads: 0, tails: 0 });
  };

  const copyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const face = result === "Heads" ? "H" : result === "Tails" ? "T" : "?";

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
        <div
          className={`flex h-28 w-28 items-center justify-center rounded-full border-4 border-[var(--accent-primary)] bg-[var(--accent-soft)] font-mono text-5xl font-bold text-[var(--accent-primary)] transition-transform duration-500 ${
            flipping ? "animate-pulse scale-90" : "scale-100"
          }`}
          aria-hidden="true"
        >
          {flipping ? "…" : face}
        </div>
        <div role="status" aria-live="polite" className="text-center">
          <div className="text-lg font-semibold text-[var(--text-primary)]">
            {flipping
              ? "Coin is in the air…"
              : result
                ? result
                : "Press Flip to toss the coin"}
          </div>
          <div className="mt-1 text-xs text-[var(--text-secondary)]">
            Heads {stats.heads} · Tails {stats.tails} ·{" "}
            {stats.heads + stats.tails} flips
          </div>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={flip}
            disabled={flipping}
            className={primaryButton}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {flipping ? "Flipping…" : "Flip coin"}
          </button>
          <button
            type="button"
            onClick={() => void copyResult()}
            disabled={!result}
            className={secondaryButton}
          >
            {copied ? (
              <Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copied ? "Copied" : "Copy result"}
          </button>
          <button
            type="button"
            onClick={reset}
            disabled={flipping || history.length === 0}
            className={secondaryButton}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Recent flips
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {history.map((item, index) => (
              <span
                key={`${item}-${index}`}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs ${
                  item === "Heads"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]"
                }`}
              >
                {item}
              </span>
            ))}
          </div>
        </div>
      )}

      <p className="text-xs text-[var(--text-muted)]">
        Each toss is an independent 50/50 result. Use it for quick decisions,
        classroom demonstrations or settling who pays for coffee.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dice Roller                                                         */
/* ------------------------------------------------------------------ */

export function DiceRoller() {
  const [count, setCount] = useState(2);
  const [sides, setSides] = useState(6);
  const [result, setResult] = useState<DiceRollResult | null>(null);
  const [rolling, setRolling] = useState(false);
  const [history, setHistory] = useState<DiceRollResult[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    []
  );

  const roll = () => {
    if (rolling) return;
    setRolling(true);
    timerRef.current = window.setTimeout(() => {
      const next = rollDice({ count, sides });
      setResult(next);
      setHistory((prev) => [next, ...prev].slice(0, 6));
      setRolling(false);
    }, 480);
  };

  const displayValues = rolling
    ? Array.from({ length: count }, () => null)
    : result
      ? result.values
      : Array.from({ length: count }, () => null);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="dice-count" className={labelClass}>
            Number of dice: {count}
          </label>
          <input
            id="dice-count"
            type="range"
            min={1}
            max={6}
            value={count}
            disabled={rolling}
            onChange={(event) => {
              setCount(Number(event.target.value));
              setResult(null);
            }}
            className="mt-3 w-full accent-[var(--accent-primary)]"
          />
        </div>
        <div>
          <label htmlFor="dice-sides" className={labelClass}>
            Sides per die
          </label>
          <select
            id="dice-sides"
            value={sides}
            disabled={rolling}
            onChange={(event) => {
              setSides(Number(event.target.value));
              setResult(null);
            }}
            className={selectClass}
          >
            {[4, 6, 8, 10, 12, 20, 100].map((value) => (
              <option key={value} value={value}>
                d{value} ({value} sides)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
        {displayValues.map((value, index) => (
          <div
            key={index}
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border text-2xl font-semibold ${
              value === null
                ? "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)]"
                : "border-[var(--accent-primary)] bg-[var(--accent-soft)] font-mono text-[var(--accent-primary)]"
            } ${rolling ? "animate-pulse" : ""}`}
          >
            {rolling ? "…" : value === null ? "–" : value}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="status" aria-live="polite" className="text-sm text-[var(--text-primary)]">
          {rolling ? (
            "Rolling the dice…"
          ) : result ? (
            <>
              Rolled{" "}
              <span className="font-mono font-semibold">
                {result.values.join(" + ")}
              </span>{" "}
              = <span className="font-mono font-semibold">{result.total}</span>
            </>
          ) : (
            <span className="text-[var(--text-secondary)]">
              Choose your dice and roll.
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={roll}
            disabled={rolling}
            className={primaryButton}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {rolling ? "Rolling…" : "Roll dice"}
          </button>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setHistory([]);
            }}
            disabled={rolling || (!result && history.length === 0)}
            className={secondaryButton}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {history.length > 0 && (
        <div>
          <div className="text-xs font-medium text-[var(--text-secondary)]">
            Recent rolls
          </div>
          <ul className="mt-2 space-y-1.5">
            {history.map((entry, index) => (
              <li
                key={`${index}-${entry.total}-${entry.values.join(",")}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-secondary)]"
              >
                <span>{entry.values.join(" + ")}</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  total {entry.total}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
