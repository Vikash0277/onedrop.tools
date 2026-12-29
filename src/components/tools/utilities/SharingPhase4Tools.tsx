"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Download, Eraser, Plus, Trash2 } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ResultActions } from "@/components/tools/developer/ResultActions";

const labelClass = "block text-xs font-medium text-[var(--text-secondary)]";
const inputClass = "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const textareaClass = "w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const primaryButton = "inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";
const secondaryButton = "inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]";

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function SimpleNotepad({ storageKey, placeholder, title }: { storageKey: string; placeholder: string; title: string }) {
  const [text, setText, hydrated] = useLocalStorage<string>(storageKey, "");
  const [saved, setSaved] = useState(false);
  const save = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1200);
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={storageKey} className={labelClass}>{title}</label>
        <span className="text-xs text-[var(--text-muted)]">{hydrated ? `${text.length} characters · saved in this browser` : "Loading…"}</span>
      </div>
      <textarea id={storageKey} rows={14} value={text} onChange={(event) => setText(event.target.value)} placeholder={placeholder} className={textareaClass} spellCheck />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={save} className={primaryButton}>{saved ? <Check className="h-4 w-4" /> : null}Save note</button>
        <ResultActions value={text} fileName={`${storageKey}.txt`} />
        <button type="button" onClick={() => setText("")} className={secondaryButton}><Trash2 className="h-4 w-4" />Clear</button>
      </div>
      <p className="text-xs text-[var(--text-muted)]">Notes stay in this browser&apos;s local storage. Clearing browser data removes them.</p>
    </div>
  );
}

export function OnlineNotepadLocal() {
  return <SimpleNotepad storageKey="tooldrop-notepad" title="Notepad" placeholder="Write meeting notes, drafts or quick ideas…" />;
}

export function ScratchpadLocal() {
  return <SimpleNotepad storageKey="tooldrop-scratchpad" title="Scratchpad" placeholder="Jot temporary calculations or snippets…" />;
}

interface StickyNote { id: string; text: string; }
export function StickyNotesLocal() {
  const [notes, setNotes, hydrated] = useLocalStorage<StickyNote[]>("tooldrop-sticky-notes", []);
  const [draft, setDraft] = useState("");
  const addNote = () => {
    const text = draft.trim();
    if (!text) return;
    setNotes((current) => [{ id: makeId(), text }, ...current]);
    setDraft("");
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <label htmlFor="sticky-draft" className={labelClass}>New sticky note</label>
          <input id="sticky-draft" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addNote(); }} placeholder="Call the supplier tomorrow…" className={inputClass} />
        </div>
        <button type="button" onClick={addNote} disabled={!draft.trim()} className={primaryButton}><Plus className="h-4 w-4" />Add note</button>
      </div>
      {!hydrated ? <p className="text-sm text-[var(--text-muted)]">Loading notes…</p> : notes.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No sticky notes yet. Add one above.</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          {notes.map((note) => (
            <div key={note.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <textarea aria-label="Sticky note text" rows={3} value={note.text} onChange={(event) => setNotes((current) => current.map((item) => item.id === note.id ? { ...item, text: event.target.value } : item))} className={textareaClass} />
              <div className="mt-2 flex justify-end">
                <button type="button" aria-label="Delete note" onClick={() => setNotes((current) => current.filter((item) => item.id !== note.id))} className={secondaryButton}><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface TodoItem { id: string; text: string; done: boolean; }
export function ToDoListLocal() {
  const [items, setItems, hydrated] = useLocalStorage<TodoItem[]>("tooldrop-todo-list", []);
  const [draft, setDraft] = useState("");
  const addItem = () => {
    const text = draft.trim();
    if (!text) return;
    setItems((current) => [...current, { id: makeId(), text, done: false }]);
    setDraft("");
  };
  const remaining = items.filter((item) => !item.done).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1 space-y-1.5">
          <label htmlFor="todo-draft" className={labelClass}>Add a task</label>
          <input id="todo-draft" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addItem(); }} placeholder="Send the revised quote" className={inputClass} />
        </div>
        <button type="button" onClick={addItem} disabled={!draft.trim()} className={primaryButton}><Plus className="h-4 w-4" />Add task</button>
      </div>
      {hydrated && items.length > 0 && (
        <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
          <span>{remaining} of {items.length} tasks remaining</span>
          <button type="button" onClick={() => setItems([])} className="hover:text-[var(--text-primary)]">Clear all</button>
        </div>
      )}
      {!hydrated ? <p className="text-sm text-[var(--text-muted)]">Loading tasks…</p> : items.length === 0 ? <p className="text-sm text-[var(--text-muted)]">No tasks yet. Add your first task above.</p> : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5">
              <input type="checkbox" aria-label={`Mark ${item.text} done`} checked={item.done} onChange={() => setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, done: !entry.done } : entry))} className="size-4 accent-[var(--accent-primary)]" />
              <span className={`flex-1 break-words text-sm ${item.done ? "text-[var(--text-muted)] line-through" : "text-[var(--text-primary)]"}`}>{item.text}</span>
              <button type="button" aria-label="Delete task" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))} className="text-[var(--text-muted)] hover:text-[var(--danger)]"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function readTokenColour(token: string): string {
  if (typeof window === "undefined") return "color-mix(in srgb, currentColor 100%, transparent)";
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}

function toHexColour(value: string): string {
  if (/^#[0-9a-f]{6}$/i.test(value)) return value;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return value;
  ctx.fillStyle = "transparent";
  ctx.fillStyle = value;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return `#${[r, g, b].map((part) => part.toString(16).padStart(2, "0")).join("")}`;
}

function CanvasBoard({ storageKey, title, hint }: { storageKey: string; title: string; hint: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const backgroundRef = useRef("Canvas");
  const [hasStrokes, setHasStrokes] = useState(false);
  const [colour, setColour] = useState("");
  const [width, setWidth] = useState(4);
  const [erase, setErase] = useState(false);

  const activeColour = colour || (typeof window !== "undefined" ? toHexColour(readTokenColour("--text-primary")) : "CanvasText");

  const resetCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    backgroundRef.current = readTokenColour("--bg-card") || "Canvas";
    ctx.fillStyle = backgroundRef.current;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setHasStrokes(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const saved = window.localStorage.getItem(storageKey);
    resetCanvas();
    if (saved) {
      const image = new Image();
      image.onload = () => {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(image, 0, 0);
          setHasStrokes(true);
        }
      };
      image.src = saved;
    }
  }, [resetCanvas, storageKey]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * canvas.width, y: ((event.clientY - rect.top) / rect.height) * canvas.height };
  };
  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    canvas.setPointerCapture(event.pointerId);
    drawing.current = true;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const p = point(event);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const p = point(event);
    ctx.strokeStyle = erase ? backgroundRef.current : activeColour;
    ctx.lineWidth = erase ? width * 3 : width;
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    setHasStrokes(true);
  };
  const end = () => {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      window.localStorage.setItem(storageKey, canvas.toDataURL("image/png"));
    } catch { /* ignore quota errors */ }
  };
  const download = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const anchor = document.createElement("a");
    anchor.href = canvas.toDataURL("image/png");
    anchor.download = `${storageKey}.png`;
    anchor.click();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${storageKey}-colour`} className="text-xs font-medium text-[var(--text-secondary)]">Colour</label>
        <input id={`${storageKey}-colour`} type="color" value={activeColour} onChange={(event) => setColour(event.target.value)} className="h-9 w-12 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-transparent" />
        <label htmlFor={`${storageKey}-size`} className="text-xs font-medium text-[var(--text-secondary)]">Brush {width}px</label>
        <input id={`${storageKey}-size`} type="range" min={1} max={24} value={width} onChange={(event) => setWidth(Number(event.target.value))} className="accent-[var(--accent-primary)]" />
        <button type="button" onClick={() => setErase((v) => !v)} className={erase ? primaryButton : secondaryButton}><Eraser className="h-4 w-4" />{erase ? "Eraser on" : "Eraser"}</button>
        <button type="button" onClick={() => { resetCanvas(); try { window.localStorage.removeItem(storageKey); } catch { /* ignore */ } }} className={secondaryButton}>Clear</button>
        <button type="button" onClick={download} disabled={!hasStrokes} className={primaryButton}><Download className="h-4 w-4" />Download PNG</button>
      </div>
      <canvas ref={canvasRef} width={960} height={540} aria-label={`${title} canvas`} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} className="aspect-video w-full touch-none rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]" />
      <p className="text-xs text-[var(--text-muted)]">{hint}</p>
    </div>
  );
}

export function SketchPad() {
  return <CanvasBoard storageKey="tooldrop-sketch-pad" title="Sketch pad" hint="Draw with a mouse, pen or finger. The sketch is kept locally in this browser." />;
}

export function WhiteboardLocal() {
  return <CanvasBoard storageKey="tooldrop-whiteboard" title="Whiteboard" hint="Use the whiteboard for quick diagrams and explanations. Everything stays on your device." />;
}
