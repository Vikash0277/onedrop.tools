"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookmarkPlus,
  Check,
  Clipboard,
  Download,
  Eraser,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ResultActions } from "@/components/tools/developer/ResultActions";
import { escapeXml } from "@/lib/engines/phase30";
import { addDaysIso, toggleHabitDate, weekDates } from "@/lib/engines/phase32";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass =
  "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const selectClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton =
  "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40";
const secondaryButton =
  "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40";
const iconButton =
  "inline-flex size-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] disabled:opacity-40";
const cardClass = "rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4";

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function localIso(date = new Date()): string {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function ErrorAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]">
      {message}
    </div>
  );
}

function downloadText(content: string, fileName: string, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function resolveCssVars(svg: string): string {
  const styles = getComputedStyle(document.documentElement);
  return svg.replace(/var\((--[a-z0-9-]+)\)/gi, (match, token: string) => {
    const value = styles.getPropertyValue(token).trim();
    return value || match;
  });
}

/* ── Bookmark manager ───────────────────────────────────────────────────── */

interface BookmarkEntry {
  id: string;
  title: string;
  url: string;
}

function normalizeUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function BookmarkManagerLocal() {
  const [bookmarks, setBookmarks, hydrated] = useLocalStorage<BookmarkEntry[]>("tooldrop-local-bookmarks", []);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const addBookmark = () => {
    const normalized = normalizeUrl(url);
    if (!normalized) {
      setError("Enter a full http or https URL, for example https://example.com.");
      return;
    }
    let host = normalized;
    try {
      host = new URL(normalized).hostname.replace(/^www\./, "");
    } catch {
      // Keep the normalized string as the label.
    }
    const entry: BookmarkEntry = {
      id: makeId(),
      title: title.trim() || host,
      url: normalized,
    };
    setBookmarks((current) => [entry, ...current]);
    setTitle("");
    setUrl("");
    setError(null);
  };

  const filtered = useMemo(() => {
    const clean = query.trim().toLowerCase();
    if (!clean) return bookmarks;
    return bookmarks.filter((item) => `${item.title} ${item.url}`.toLowerCase().includes(clean));
  }, [bookmarks, query]);

  return (
    <div className="space-y-4">
      <div className={`${cardClass} grid gap-3 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end`}>
        <div className="space-y-1.5">
          <label htmlFor="bookmark-title" className={labelClass}>Title (optional)</label>
          <input id="bookmark-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Docs homepage" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="bookmark-url" className={labelClass}>URL</label>
          <input id="bookmark-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" className={inputClass} />
        </div>
        <button type="button" onClick={addBookmark} className={primaryButton}><BookmarkPlus className="size-4" aria-hidden="true" /> Add bookmark</button>
      </div>
      {error && <ErrorAlert message={error} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <input aria-label="Search bookmarks" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search bookmarks" className={`${inputClass} max-w-xs`} />
        <span className="text-xs text-[var(--text-muted)]">{bookmarks.length} saved locally · click a title to open in a new tab</span>
      </div>
      {!hydrated ? (
        <p className="text-sm text-[var(--text-muted)]">Loading local bookmarks…</p>
      ) : bookmarks.length === 0 ? (
        <div className={`${cardClass} text-sm text-[var(--text-muted)]`}>No bookmarks yet. Add a URL above; it is stored only in this browser.</div>
      ) : filtered.length === 0 ? (
        <div className={`${cardClass} text-sm text-[var(--text-muted)]`}>No bookmarks match that search.</div>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2">
          {filtered.map((item) => (
            <li key={item.id} className={`${cardClass} flex items-start justify-between gap-3`}>
              <div className="min-w-0">
                <a href={item.url} target="_blank" rel="noopener noreferrer" className="block truncate text-sm font-semibold text-[var(--text-primary)] underline-offset-2 hover:underline">{item.title}</a>
                <p className="mt-0.5 truncate font-mono text-xs text-[var(--text-muted)]">{item.url}</p>
              </div>
              <button type="button" aria-label={`Delete bookmark ${item.title}`} onClick={() => setBookmarks((current) => current.filter((b) => b.id !== item.id))} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
            </li>
          ))}
        </ul>
      )}
      {bookmarks.length > 0 && (
        <button type="button" onClick={() => setBookmarks([])} className={secondaryButton}><Trash2 className="size-4" aria-hidden="true" /> Clear all bookmarks</button>
      )}
    </div>
  );
}

/* ── Clipboard history ──────────────────────────────────────────────────── */

interface ClipEntry {
  id: string;
  text: string;
  at: number;
}

export function ClipboardHistoryLocal() {
  const [history, setHistory, hydrated] = useLocalStorage<ClipEntry[]>("tooldrop-local-clipboard", []);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const saveDraft = () => {
    const clean = draft.trim();
    if (!clean) {
      setError("Paste or type some text first.");
      return;
    }
    setHistory((current) => [{ id: makeId(), text: clean, at: Date.now() }, ...current.filter((item) => item.text !== clean)].slice(0, 50));
    setDraft("");
    setError(null);
  };

  const readClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) throw new Error("Clipboard reading is not supported in this browser.");
      const text = await navigator.clipboard.readText();
      if (!text) {
        setError("The clipboard is empty or contains no text.");
        return;
      }
      setDraft(text);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clipboard access was blocked. Paste the text into the box instead.");
    }
  };

  const copyEntry = async (entry: ClipEntry) => {
    try {
      await navigator.clipboard.writeText(entry.text);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId((id) => (id === entry.id ? null : id)), 1600);
    } catch {
      setError("Clipboard access was blocked. Select the text and copy it manually.");
    }
  };

  return (
    <div className="space-y-4">
      <div className={`${cardClass} space-y-3`}>
        <div className="space-y-1.5">
          <label htmlFor="clipboard-draft" className={labelClass}>Text to keep</label>
          <textarea id="clipboard-draft" value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} placeholder="Paste text here" className={textareaClass} spellCheck={false} />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={saveDraft} className={primaryButton}><Save className="size-4" aria-hidden="true" /> Save to history</button>
          <button type="button" onClick={() => void readClipboard()} className={secondaryButton}><Clipboard className="size-4" aria-hidden="true" /> Try reading clipboard</button>
        </div>
        {error && <ErrorAlert message={error} />}
        <p className="text-xs text-[var(--text-muted)]">Browsers block background clipboard monitoring, so save snippets with the paste box or the clipboard button. History is capped at 50 items in local storage.</p>
      </div>
      {!hydrated ? (
        <p className="text-sm text-[var(--text-muted)]">Loading local history…</p>
      ) : history.length === 0 ? (
        <div className={`${cardClass} text-sm text-[var(--text-muted)]`}>No saved snippets yet.</div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[var(--text-muted)]">{history.length} saved snippet{history.length === 1 ? "" : "s"}</span>
            <button type="button" onClick={() => setHistory([])} className={secondaryButton}><Trash2 className="size-4" aria-hidden="true" /> Clear history</button>
          </div>
          <ul className="space-y-2">
            {history.map((entry) => (
              <li key={entry.id} className={`${cardClass} space-y-2`}>
                <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono text-sm text-[var(--text-primary)]">{entry.text}</pre>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[var(--text-muted)]">{new Date(entry.at).toLocaleString()}</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => void copyEntry(entry)} className={secondaryButton}>
                      {copiedId === entry.id ? <Check className="size-4" aria-hidden="true" /> : <Clipboard className="size-4" aria-hidden="true" />}
                      {copiedId === entry.id ? "Copied" : "Copy"}
                    </button>
                    <button type="button" aria-label="Delete snippet" onClick={() => setHistory((current) => current.filter((item) => item.id !== entry.id))} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ── Drawing pad ────────────────────────────────────────────────────────── */

export function DrawingPad() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const backgroundRef = useRef("#ffffff");
  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [color, setColor] = useState("");
  const [size, setSize] = useState(4);
  const [hasDrawn, setHasDrawn] = useState(false);

  const paintBackground = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue("--bg-card").trim() || "#ffffff";
    backgroundRef.current = bg;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, []);

  useEffect(() => {
    paintBackground();
    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue("--accent-primary").trim() || "#2563eb";
    queueMicrotask(() => setColor(accent));
  }, [paintBackground]);

  const pointFromEvent = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * canvas.width) / rect.width,
      y: ((event.clientY - rect.top) * canvas.height) / rect.height,
    };
  };

  const strokeTo = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = tool === "eraser" ? backgroundRef.current : color || "#2563eb";
    ctx.lineWidth = tool === "eraser" ? size * 3 : size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointFromEvent(event);
    drawingRef.current = true;
    lastPointRef.current = point;
    const ctx = event.currentTarget.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = tool === "eraser" ? backgroundRef.current : color || "#2563eb";
    ctx.beginPath();
    ctx.arc(point.x, point.y, (tool === "eraser" ? size * 3 : size) / 2, 0, Math.PI * 2);
    ctx.fill();
    setHasDrawn(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const point = pointFromEvent(event);
    const last = lastPointRef.current;
    if (last) strokeTo(last, point);
    lastPointRef.current = point;
  };

  const stopDrawing = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const clear = () => {
    paintBackground();
    setHasDrawn(false);
  };

  const downloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "drawing.png";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor="draw-tool" className={labelClass}>Tool</label>
          <select id="draw-tool" value={tool} onChange={(e) => setTool(e.target.value as "pen" | "eraser")} className={selectClass}>
            <option value="pen">Pen</option>
            <option value="eraser">Eraser</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="draw-color" className={labelClass}>Colour</label>
          <input id="draw-color" type="color" value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#2563eb"} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
        </div>
        <div className="min-w-36 flex-1 space-y-1.5">
          <label htmlFor="draw-size" className={labelClass}>Brush size: {size}px</label>
          <input id="draw-size" type="range" min={1} max={40} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-full accent-[var(--accent-primary)]" />
        </div>
        <button type="button" onClick={clear} className={secondaryButton}><Eraser className="size-4" aria-hidden="true" /> Clear canvas</button>
        <button type="button" onClick={downloadPng} disabled={!hasDrawn} className={primaryButton}><Download className="size-4" aria-hidden="true" /> Download PNG</button>
      </div>
      <canvas
        ref={canvasRef}
        width={960}
        height={560}
        aria-label="Drawing canvas"
        className="aspect-[12/7] w-full touch-none cursor-crosshair rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
        onPointerLeave={stopDrawing}
      />
      <p className="text-xs text-[var(--text-muted)]">Draw with a mouse, trackpad, stylus or touch. The canvas is processed and exported entirely in your browser.</p>
    </div>
  );
}

/* ── Flowchart maker ────────────────────────────────────────────────────── */

type FlowKind = "start" | "process" | "decision" | "end";
interface FlowNode {
  id: string;
  label: string;
  kind: FlowKind;
}

function buildFlowchartSvg(nodes: FlowNode[]): string {
  const rowHeight = 112;
  const height = Math.max(260, 96 + nodes.length * rowHeight);
  const width = 640;
  const centerX = width / 2;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<defs><marker id="flow-arrow" markerWidth="10" markerHeight="8" refX="8" refY="4" orient="auto"><path d="M0,0 L10,4 L0,8 z" fill="var(--text-muted)"/></marker></defs>`,
    `<rect width="${width}" height="${height}" fill="var(--bg-canvas)"/>`,
  ];
  nodes.forEach((node, index) => {
    const cy = 60 + index * rowHeight;
    if (index < nodes.length - 1) {
      parts.push(`<line x1="${centerX}" y1="${cy + 36}" x2="${centerX}" y2="${cy + rowHeight - 40}" stroke="var(--text-muted)" stroke-width="2" marker-end="url(#flow-arrow)"/>`);
    }
    const label = escapeXml(node.label.trim() || "Untitled step");
    if (node.kind === "decision") {
      parts.push(`<path d="M${centerX} ${cy - 40} L${centerX + 170} ${cy} L${centerX} ${cy + 40} L${centerX - 170} ${cy} Z" fill="var(--accent-soft)" stroke="var(--accent-primary)" stroke-width="2"/>`);
    } else if (node.kind === "start" || node.kind === "end") {
      parts.push(`<rect x="${centerX - 110}" y="${cy - 28}" width="220" height="56" rx="28" fill="var(--bg-card)" stroke="var(--accent-primary)" stroke-width="2"/>`);
    } else {
      parts.push(`<rect x="${centerX - 160}" y="${cy - 30}" width="320" height="60" rx="12" fill="var(--bg-card)" stroke="var(--border-strong)" stroke-width="2"/>`);
    }
    parts.push(`<text x="${centerX}" y="${cy + 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="600" fill="var(--text-primary)">${label.slice(0, 34)}</text>`);
  });
  parts.push("</svg>");
  return parts.join("");
}

export function FlowchartMakerLocal() {
  const [nodes, setNodes, hydrated] = useLocalStorage<FlowNode[]>("tooldrop-local-flowchart", [
    { id: "start", label: "Start", kind: "start" },
    { id: "step", label: "Describe the next step", kind: "process" },
    { id: "end", label: "Finish", kind: "end" },
  ]);
  const [newLabel, setNewLabel] = useState("");
  const [newKind, setNewKind] = useState<FlowKind>("process");
  const [error, setError] = useState<string | null>(null);
  const svg = useMemo(() => buildFlowchartSvg(nodes), [nodes]);

  const addNode = () => {
    const label = newLabel.trim();
    if (!label) {
      setError("Enter a label for the new step.");
      return;
    }
    setNodes((current) => [...current, { id: makeId(), label, kind: newKind }]);
    setNewLabel("");
    setError(null);
  };

  const updateNode = (id: string, patch: Partial<FlowNode>) => setNodes((current) => current.map((node) => (node.id === id ? { ...node, ...patch } : node)));
  const moveNode = (index: number, direction: -1 | 1) => {
    setNodes((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const downloadSvg = () => downloadText(resolveCssVars(svg), "flowchart.svg", "image/svg+xml");

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className={`${cardClass} grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end`}>
          <div className="space-y-1.5">
            <label htmlFor="flow-label" className={labelClass}>New step label</label>
            <input id="flow-label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Review the draft" className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="flow-kind" className={labelClass}>Shape</label>
            <select id="flow-kind" value={newKind} onChange={(e) => setNewKind(e.target.value as FlowKind)} className={selectClass}>
              <option value="process">Process</option>
              <option value="decision">Decision</option>
              <option value="start">Start</option>
              <option value="end">End</option>
            </select>
          </div>
          <button type="button" onClick={addNode} className={primaryButton}><Plus className="size-4" aria-hidden="true" /> Add</button>
        </div>
        {error && <ErrorAlert message={error} />}
        {!hydrated ? (
          <p className="text-sm text-[var(--text-muted)]">Loading saved flowchart…</p>
        ) : (
          <ol className="space-y-2">
            {nodes.map((node, index) => (
              <li key={node.id} className={`${cardClass} grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center`}>
                <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
                  <label className="sr-only" htmlFor={`flow-node-${node.id}`}>Step {index + 1} label</label>
                  <input id={`flow-node-${node.id}`} value={node.label} onChange={(e) => updateNode(node.id, { label: e.target.value })} className={inputClass} />
                  <select aria-label={`Shape for step ${index + 1}`} value={node.kind} onChange={(e) => updateNode(node.id, { kind: e.target.value as FlowKind })} className={selectClass}>
                    <option value="start">Start</option>
                    <option value="process">Process</option>
                    <option value="decision">Decision</option>
                    <option value="end">End</option>
                  </select>
                </div>
                <div className="flex gap-1">
                  <button type="button" aria-label="Move step up" disabled={index === 0} onClick={() => moveNode(index, -1)} className={iconButton}><ArrowUp className="size-4" aria-hidden="true" /></button>
                  <button type="button" aria-label="Move step down" disabled={index === nodes.length - 1} onClick={() => moveNode(index, 1)} className={iconButton}><ArrowDown className="size-4" aria-hidden="true" /></button>
                  <button type="button" aria-label="Delete step" onClick={() => setNodes((current) => current.filter((item) => item.id !== node.id))} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className={`${cardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Flowchart preview</h2>
          <button type="button" onClick={downloadSvg} disabled={nodes.length === 0} className={primaryButton}><Download className="size-4" aria-hidden="true" /> Download SVG</button>
        </div>
        <div className="max-h-[560px] overflow-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-xs text-[var(--text-muted)]">Steps are connected top to bottom. Changes are saved in this browser only.</p>
      </div>
    </div>
  );
}

/* ── Habit tracker ──────────────────────────────────────────────────────── */

interface Habit {
  id: string;
  name: string;
  doneDates: string[];
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function HabitTrackerLocal() {
  const [habits, setHabits, hydrated] = useLocalStorage<Habit[]>("tooldrop-local-habits", []);
  const [name, setName] = useState("");
  const [today, setToday] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => setToday(localIso()));
  }, []);

  const week = useMemo(() => (today ? weekDates(today) : []), [today]);

  const addHabit = () => {
    const clean = name.trim();
    if (!clean) {
      setError("Enter a habit name first.");
      return;
    }
    setHabits((current) => [...current, { id: makeId(), name: clean, doneDates: [] }]);
    setName("");
    setError(null);
  };

  const toggle = (habitId: string, dateIso: string) => {
    setHabits((current) => current.map((habit) => (habit.id === habitId ? { ...habit, doneDates: toggleHabitDate(habit.doneDates, dateIso) } : habit)));
  };

  const streak = (doneDates: string[]) => {
    if (!today) return 0;
    let cursor = doneDates.includes(today) ? today : addDaysIso(today, -1);
    let count = 0;
    while (doneDates.includes(cursor)) {
      count += 1;
      cursor = addDaysIso(cursor, -1);
    }
    return count;
  };

  return (
    <div className="space-y-4">
      <div className={`${cardClass} grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end`}>
        <div className="space-y-1.5">
          <label htmlFor="habit-name" className={labelClass}>New habit</label>
          <input id="habit-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Read 20 minutes" className={inputClass} />
        </div>
        <button type="button" onClick={addHabit} className={primaryButton}><Plus className="size-4" aria-hidden="true" /> Add habit</button>
      </div>
      {error && <ErrorAlert message={error} />}
      {!hydrated || !today ? (
        <p className="text-sm text-[var(--text-muted)]">Loading local habits…</p>
      ) : habits.length === 0 ? (
        <div className={`${cardClass} text-sm text-[var(--text-muted)]`}>No habits yet. Add one above and tick days off during the week.</div>
      ) : (
        <div className="space-y-3">
          {habits.map((habit) => {
            const doneThisWeek = week.filter((date) => habit.doneDates.includes(date)).length;
            return (
              <article key={habit.id} className={`${cardClass} space-y-3`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">{habit.name}</h2>
                    <p className="text-xs text-[var(--text-muted)]">Current streak: {streak(habit.doneDates)} day{streak(habit.doneDates) === 1 ? "" : "s"} · {doneThisWeek}/7 this week · {habit.doneDates.length} total</p>
                  </div>
                  <button type="button" aria-label={`Delete habit ${habit.name}`} onClick={() => setHabits((current) => current.filter((item) => item.id !== habit.id))} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {week.map((date, index) => {
                    const done = habit.doneDates.includes(date);
                    const isToday = date === today;
                    return (
                      <button
                        key={date}
                        type="button"
                        aria-pressed={done}
                        aria-label={`${done ? "Mark not done" : "Mark done"} on ${date}`}
                        onClick={() => toggle(habit.id, date)}
                        className={`rounded-xl border px-1 py-2 text-center text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                          done
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                            : `border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] ${isToday ? "ring-1 ring-[var(--accent-primary)]" : ""}`
                        }`}
                      >
                        <div className="font-medium">{WEEKDAYS[index]}</div>
                        <div className="mt-0.5 font-mono text-[11px] opacity-80">{date.slice(8)}</div>
                      </button>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── Journal ────────────────────────────────────────────────────────────── */

interface JournalEntry {
  id: string;
  date: string;
  title: string;
  body: string;
  updatedAt: number;
}

export function JournalLocal() {
  const [entries, setEntries, hydrated] = useLocalStorage<JournalEntry[]>("tooldrop-local-journal", []);
  const [date, setDate] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!date) queueMicrotask(() => setDate((current) => current || localIso()));
  }, [date]);

  const saveEntry = () => {
    if (!body.trim()) {
      setError("Write something in the entry body before saving.");
      return;
    }
    const entryDate = date || localIso();
    if (editingId) {
      setEntries((current) => current.map((item) => (item.id === editingId ? { ...item, date: entryDate, title: title.trim() || "Untitled entry", body: body.trim(), updatedAt: Date.now() } : item)));
    } else {
      setEntries((current) => [{ id: makeId(), date: entryDate, title: title.trim() || "Untitled entry", body: body.trim(), updatedAt: Date.now() }, ...current]);
    }
    setEditingId(null);
    setTitle("");
    setBody("");
    setError(null);
  };

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setTitle(entry.title);
    setBody(entry.body);
    setError(null);
  };

  const sorted = useMemo(() => [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt), [entries]);
  const exportText = useMemo(
    () => sorted.map((entry) => `${entry.date} — ${entry.title}\n${entry.body}`).join("\n\n———\n\n"),
    [sorted]
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className={`${cardClass} space-y-3`}>
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">{editingId ? "Edit entry" : "New entry"}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="journal-date" className={labelClass}>Date</label>
            <input id="journal-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="journal-title" className={labelClass}>Title (optional)</label>
            <input id="journal-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Morning pages" className={inputClass} />
          </div>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="journal-body" className={labelClass}>Entry</label>
          <textarea id="journal-body" value={body} onChange={(e) => setBody(e.target.value)} rows={8} placeholder="Write freely. Entries stay in this browser." className={textareaClass} />
        </div>
        {error && <ErrorAlert message={error} />}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={saveEntry} className={primaryButton}><Save className="size-4" aria-hidden="true" /> {editingId ? "Update entry" : "Save entry"}</button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setTitle(""); setBody(""); setDate(localIso()); }} className={secondaryButton}>Cancel edit</button>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)]">Journal entries are saved under this browser profile only. Export a copy before clearing site data.</p>
      </div>
      <div className={`${cardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Saved entries</h2>
          {sorted.length > 0 && <ResultActions value={exportText} fileName="journal-export.txt" />}
        </div>
        {!hydrated ? (
          <p className="text-sm text-[var(--text-muted)]">Loading saved entries…</p>
        ) : sorted.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No entries yet. Your first saved entry will appear here.</p>
        ) : (
          <ul className="max-h-[560px] space-y-2 overflow-auto pr-1">
            {sorted.map((entry) => (
              <li key={entry.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-[var(--text-muted)]">{entry.date}</p>
                    <h3 className="truncate text-sm font-semibold text-[var(--text-primary)]">{entry.title}</h3>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" aria-label={`Edit entry ${entry.title}`} onClick={() => startEdit(entry)} className={iconButton}><Pencil className="size-4" aria-hidden="true" /></button>
                    <button type="button" aria-label={`Delete entry ${entry.title}`} onClick={() => setEntries((current) => current.filter((item) => item.id !== entry.id))} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-sm text-[var(--text-secondary)]">{entry.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ── Kanban board ───────────────────────────────────────────────────────── */

interface KanbanCard {
  id: string;
  text: string;
}

type KanbanColumnId = "todo" | "doing" | "done";
type KanbanBoard = Record<KanbanColumnId, KanbanCard[]>;

const KANBAN_COLUMNS: { id: KanbanColumnId; title: string }[] = [
  { id: "todo", title: "To do" },
  { id: "doing", title: "Doing" },
  { id: "done", title: "Done" },
];

export function KanbanBoardLocal() {
  const [board, setBoard, hydrated] = useLocalStorage<KanbanBoard>("tooldrop-local-kanban", { todo: [], doing: [], done: [] });
  const [text, setText] = useState("");
  const [column, setColumn] = useState<KanbanColumnId>("todo");
  const [error, setError] = useState<string | null>(null);

  const addCard = () => {
    const clean = text.trim();
    if (!clean) {
      setError("Type a card title before adding it.");
      return;
    }
    setBoard((current) => ({ ...current, [column]: [...current[column], { id: makeId(), text: clean }] }));
    setText("");
    setError(null);
  };

  const moveCard = (from: KanbanColumnId, cardId: string, direction: -1 | 1) => {
    const fromIndex = KANBAN_COLUMNS.findIndex((col) => col.id === from);
    const toColumn = KANBAN_COLUMNS[fromIndex + direction];
    if (!toColumn) return;
    setBoard((current) => {
      const card = current[from].find((item) => item.id === cardId);
      if (!card) return current;
      return {
        ...current,
        [from]: current[from].filter((item) => item.id !== cardId),
        [toColumn.id]: [...current[toColumn.id], card],
      };
    });
  };

  const deleteCard = (from: KanbanColumnId, cardId: string) => {
    setBoard((current) => ({ ...current, [from]: current[from].filter((item) => item.id !== cardId) }));
  };

  return (
    <div className="space-y-4">
      <div className={`${cardClass} grid gap-3 sm:grid-cols-[1.4fr_auto_auto] sm:items-end`}>
        <div className="space-y-1.5">
          <label htmlFor="kanban-text" className={labelClass}>New card</label>
          <input id="kanban-text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Draft the launch checklist" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="kanban-column" className={labelClass}>Column</label>
          <select id="kanban-column" value={column} onChange={(e) => setColumn(e.target.value as KanbanColumnId)} className={selectClass}>
            {KANBAN_COLUMNS.map((col) => <option key={col.id} value={col.id}>{col.title}</option>)}
          </select>
        </div>
        <button type="button" onClick={addCard} className={primaryButton}><Plus className="size-4" aria-hidden="true" /> Add card</button>
      </div>
      {error && <ErrorAlert message={error} />}
      {!hydrated ? (
        <p className="text-sm text-[var(--text-muted)]">Loading saved board…</p>
      ) : (
        <div className="grid gap-3 md:grid-cols-3">
          {KANBAN_COLUMNS.map((col, colIndex) => (
            <section key={col.id} aria-label={`${col.title} column`} className={`${cardClass} space-y-2`}>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">{col.title}</h2>
                <span className="font-mono text-xs text-[var(--text-muted)]">{board[col.id]?.length ?? 0}</span>
              </div>
              {(!board[col.id] || board[col.id].length === 0) && <p className="rounded-xl border border-dashed border-[var(--border-subtle)] p-3 text-xs text-[var(--text-muted)]">No cards here yet.</p>}
              {board[col.id]?.map((card) => (
                <div key={card.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                  <p className="whitespace-pre-wrap text-sm text-[var(--text-primary)]">{card.text}</p>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <button type="button" aria-label="Move card to previous column" disabled={colIndex === 0} onClick={() => moveCard(col.id, card.id, -1)} className={iconButton}><ArrowLeft className="size-4" aria-hidden="true" /></button>
                    <button type="button" aria-label="Delete card" onClick={() => deleteCard(col.id, card.id)} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
                    <button type="button" aria-label="Move card to next column" disabled={colIndex === KANBAN_COLUMNS.length - 1} onClick={() => moveCard(col.id, card.id, 1)} className={iconButton}><ArrowRight className="size-4" aria-hidden="true" /></button>
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
      <p className="text-xs text-[var(--text-muted)]">Cards are stored in this browser with local storage. Use the arrow buttons to move cards between columns.</p>
    </div>
  );
}

/* ── Mind map ───────────────────────────────────────────────────────────── */

interface MindBranch {
  id: string;
  label: string;
}

interface MindMapData {
  center: string;
  branches: MindBranch[];
}

function buildMindMapSvg(data: MindMapData): string {
  const width = 860;
  const height = 560;
  const cx = width / 2;
  const cy = height / 2;
  const branches = data.branches;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="var(--bg-canvas)"/>`,
  ];
  const count = Math.max(1, branches.length);
  branches.forEach((branch, index) => {
    const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * 280;
    const y = cy + Math.sin(angle) * 180;
    parts.push(`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--accent-primary)" stroke-width="2"/>`);
    parts.push(`<rect x="${x - 85}" y="${y - 22}" width="170" height="44" rx="16" fill="var(--bg-card)" stroke="var(--border-strong)" stroke-width="1.5"/>`);
    parts.push(`<text x="${x}" y="${y + 5}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="var(--text-primary)">${escapeXml(branch.label.trim().slice(0, 22) || "Branch")}</text>`);
  });
  parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="125" ry="50" fill="var(--accent-soft)" stroke="var(--accent-primary)" stroke-width="2"/>`);
  parts.push(`<text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="var(--text-primary)">${escapeXml((data.center.trim() || "Central idea").slice(0, 24))}</text>`);
  parts.push("</svg>");
  return parts.join("");
}

export function MindMapMakerLocal() {
  const [data, setData, hydrated] = useLocalStorage<MindMapData>("tooldrop-local-mindmap", {
    center: "Launch plan",
    branches: [
      { id: "b1", label: "Research" },
      { id: "b2", label: "Design" },
      { id: "b3", label: "Build" },
      { id: "b4", label: "Share" },
    ],
  });
  const [branchLabel, setBranchLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const svg = useMemo(() => buildMindMapSvg(data), [data]);

  const addBranch = () => {
    const clean = branchLabel.trim();
    if (!clean) {
      setError("Enter a branch label first.");
      return;
    }
    setData((current) => ({ ...current, branches: [...current.branches, { id: makeId(), label: clean }] }));
    setBranchLabel("");
    setError(null);
  };

  const downloadSvg = () => downloadText(resolveCssVars(svg), "mind-map.svg", "image/svg+xml");

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label htmlFor="mind-center" className={labelClass}>Central idea</label>
          <input id="mind-center" value={data.center} onChange={(e) => setData((current) => ({ ...current, center: e.target.value }))} className={inputClass} />
        </div>
        <div className={`${cardClass} grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end`}>
          <div className="space-y-1.5">
            <label htmlFor="mind-branch" className={labelClass}>New branch</label>
            <input id="mind-branch" value={branchLabel} onChange={(e) => setBranchLabel(e.target.value)} placeholder="Next milestone" className={inputClass} />
          </div>
          <button type="button" onClick={addBranch} className={primaryButton}><Plus className="size-4" aria-hidden="true" /> Add</button>
        </div>
        {error && <ErrorAlert message={error} />}
        {!hydrated ? (
          <p className="text-sm text-[var(--text-muted)]">Loading saved mind map…</p>
        ) : data.branches.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No branches yet. Add a branch to grow the map.</p>
        ) : (
          <ul className="space-y-2">
            {data.branches.map((branch, index) => (
              <li key={branch.id} className={`${cardClass} flex items-center gap-2`}>
                <span className="font-mono text-xs text-[var(--text-muted)]">{index + 1}</span>
                <label className="sr-only" htmlFor={`mind-branch-${branch.id}`}>Branch {index + 1}</label>
                <input id={`mind-branch-${branch.id}`} value={branch.label} onChange={(e) => setData((current) => ({ ...current, branches: current.branches.map((item) => (item.id === branch.id ? { ...item, label: e.target.value } : item)) }))} className={inputClass} />
                <button type="button" aria-label={`Delete branch ${branch.label}`} onClick={() => setData((current) => ({ ...current, branches: current.branches.filter((item) => item.id !== branch.id) }))} className={iconButton}><Trash2 className="size-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className={`${cardClass} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Mind map preview</h2>
          <button type="button" onClick={downloadSvg} className={primaryButton}><Download className="size-4" aria-hidden="true" /> Download SVG</button>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="text-xs text-[var(--text-muted)]">Branches are arranged evenly around the centre. Saved only in this browser.</p>
      </div>
    </div>
  );
}
