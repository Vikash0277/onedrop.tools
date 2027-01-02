"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  AlertTriangle,
  Check,
  Circle,
  ClipboardPaste,
  Crop,
  Download,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  Loader2,
  Maximize,
  Redo2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  ACCEPTED_IMAGE_TYPES,
  IMAGE_FORMATS,
  downloadBlob,
  formatBytes,
  isImageMime,
  safeBaseName,
  type ImageMime,
} from "@/lib/image";
import {
  CROP_ASPECTS,
  DEFAULT_TRANSFORM,
  MAX_STRAIGHTEN,
  MAX_ZOOM,
  MIN_STRAIGHTEN,
  MIN_ZOOM,
  applyAspectRatio,
  calculateTransformedSize,
  centeredCrop,
  clampNumber,
  constrainCrop,
  cropOutputFileName,
  describeCropError,
  isSupportedPastedType,
  moveCrop,
  nudgeCrop,
  ratioForAspect,
  resizeCropFromHandle,
  rotateCropClockwise,
  rotateTransformClockwise,
  sanitizeCropBaseName,
  type CropHandle,
  type CropRect,
  type CropSize,
  type ImageTransform,
} from "@/lib/cropImage";
import {
  CropEngine,
  closeCropPreview,
  estimateCropSize,
  type CropPreviewSource,
} from "@/lib/imageCropClient";

interface CropDocument {
  file: File;
  name: string;
  size: number;
  width: number;
  height: number;
  preview: CropPreviewSource;
}

interface EditorState {
  crop: CropRect;
  transform: ImageTransform;
  aspectId: string;
  customRatioW: number;
  customRatioH: number;
  circle: boolean;
}

interface EstimateState {
  signature: string;
  bytes: number;
}

interface ViewState {
  width: number;
  height: number;
  fitScale: number;
  viewScale: number;
  offsetX: number;
  offsetY: number;
}

interface DragState {
  pointerId: number;
  mode: "move" | "resize" | "pan";
  handle?: CropHandle;
  startCrop: CropRect;
  startPoint: { x: number; y: number };
  startPan: { x: number; y: number };
  startClientX: number;
  startClientY: number;
  before: EditorState;
  changed: boolean;
}

interface PinchState {
  initialDistance: number;
  initialMid: { x: number; y: number };
  startZoom: number;
  startPan: { x: number; y: number };
  fitScale: number;
  imageWidth: number;
  imageHeight: number;
}

const HISTORY_LIMIT = 50;
const STAGE_PADDING = 28;
const HANDLE_HIT_RADIUS = 16;
const HANDLES: CropHandle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

const sectionTitle =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]";
const inputClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50";
const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-50";
const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40";

function inferMime(file: Pick<File, "name" | "type">): ImageMime | null {
  if (isImageMime(file.type)) return file.type;
  if (file.type === "image/jpg") return "image/jpeg";
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  return null;
}

function initialEditor(width: number, height: number): EditorState {
  return {
    crop: centeredCrop(width, height, null),
    transform: { ...DEFAULT_TRANSFORM },
    aspectId: "free",
    customRatioW: 4,
    customRatioH: 5,
    circle: false,
  };
}

function cropsEqual(a: CropRect, b: CropRect): boolean {
  return (
    a.x === b.x &&
    a.y === b.y &&
    a.width === b.width &&
    a.height === b.height
  );
}

function editorsEqual(a: EditorState, b: EditorState): boolean {
  return (
    cropsEqual(a.crop, b.crop) &&
    a.transform.rotation === b.transform.rotation &&
    a.transform.straighten === b.transform.straighten &&
    a.transform.flipH === b.transform.flipH &&
    a.transform.flipV === b.transform.flipV &&
    a.aspectId === b.aspectId &&
    a.customRatioW === b.customRatioW &&
    a.customRatioH === b.customRatioH &&
    a.circle === b.circle
  );
}

function onlyStraightenChanged(a: EditorState, b: EditorState): boolean {
  return (
    cropsEqual(a.crop, b.crop) &&
    a.transform.rotation === b.transform.rotation &&
    a.transform.flipH === b.transform.flipH &&
    a.transform.flipV === b.transform.flipV &&
    a.transform.straighten !== b.transform.straighten &&
    a.aspectId === b.aspectId &&
    a.customRatioW === b.customRatioW &&
    a.customRatioH === b.customRatioH &&
    a.circle === b.circle
  );
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable ||
    target.closest("[contenteditable='true']") !== null
  );
}

function clampPan(
  pan: { x: number; y: number },
  imageWidth: number,
  imageHeight: number,
  viewScale: number,
  stageWidth: number,
  stageHeight: number
): { x: number; y: number } {
  const maxX = (imageWidth * viewScale) / 2 + stageWidth / 2;
  const maxY = (imageHeight * viewScale) / 2 + stageHeight / 2;
  return {
    x: clampNumber(pan.x, -maxX, maxX),
    y: clampNumber(pan.y, -maxY, maxY),
  };
}

function handlePosition(
  handle: CropHandle,
  rect: { x: number; y: number; width: number; height: number }
): { x: number; y: number } {
  const midX = rect.x + rect.width / 2;
  const midY = rect.y + rect.height / 2;
  const left = rect.x;
  const right = rect.x + rect.width;
  const top = rect.y;
  const bottom = rect.y + rect.height;
  switch (handle) {
    case "n":
      return { x: midX, y: top };
    case "s":
      return { x: midX, y: bottom };
    case "e":
      return { x: right, y: midY };
    case "w":
      return { x: left, y: midY };
    case "ne":
      return { x: right, y: top };
    case "se":
      return { x: right, y: bottom };
    case "sw":
      return { x: left, y: bottom };
    default:
      return { x: left, y: top };
  }
}

function CommitNumberInput({
  id,
  label,
  value,
  min,
  max,
  onCommit,
  suffix,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
  suffix?: string;
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const skipCommit = useRef(false);

  return (
    <label htmlFor={id} className="cropper-number-field">
      <span className="cropper-number-label">{label}</span>
      <span className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          step={1}
          value={focused ? draft : String(value)}
          onFocus={(event) => {
            setFocused(true);
            setDraft(String(value));
            event.currentTarget.select();
          }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            setFocused(false);
            if (skipCommit.current) {
              skipCommit.current = false;
              setDraft(String(value));
              return;
            }
            const parsed = Number.parseFloat(draft);
            if (Number.isFinite(parsed)) {
              onCommit(parsed);
            } else {
              setDraft(String(value));
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              inputRef.current?.blur();
            } else if (event.key === "Escape") {
              event.preventDefault();
              skipCommit.current = true;
              setDraft(String(value));
              setFocused(false);
              inputRef.current?.blur();
            }
          }}
          className="cropper-number-input"
        />
        {suffix && (
          <span className="cropper-number-suffix" aria-hidden="true">
            {suffix}
          </span>
        )}
      </span>
    </label>
  );
}

export function ImageCropper({
  pendingKey = "image-cropper",
}: { pendingKey?: string } = {}) {
  const engine = useMemo(() => new CropEngine(), []);
  const [doc, setDoc] = useState<CropDocument | null>(null);
  const [editor, setEditor] = useState<EditorState>(() => initialEditor(1, 1));
  const editorRef = useRef(editor);
  const [past, setPast] = useState<EditorState[]>([]);
  const [future, setFuture] = useState<EditorState[]>([]);
  const [format, setFormat] = useState<ImageMime>("image/png");
  const [quality, setQuality] = useState(0.92);
  const [background, setBackground] = useState("#ffffff");
  const [fileNameBase, setFileNameBase] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasteHint, setPasteHint] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [estimateState, setEstimateState] = useState<EstimateState | null>(
    null
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [dragging, setDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<DragState | null>(null);
  const pinchRef = useRef<PinchState | null>(null);
  const openTokenRef = useRef(0);
  const docEpochRef = useRef(0);

  const outSize = useMemo<CropSize>(() => {
    if (!doc) return { width: 1, height: 1 };
    return calculateTransformedSize(doc.width, doc.height, editor.transform);
  }, [doc, editor.transform]);

  const activeRatio = useMemo(
    () =>
      ratioForAspect(editor.aspectId, editor.customRatioW, editor.customRatioH),
    [editor.aspectId, editor.customRatioW, editor.customRatioH]
  );

  const updateEditor = useCallback((next: EditorState) => {
    editorRef.current = next;
    setEditor(next);
  }, []);

  const applyEditor = useCallback(
    (next: EditorState) => {
      const previous = editorRef.current;
      if (editorsEqual(previous, next)) return;
      setPast((items) => {
        const last = items[items.length - 1];
        if (
          last &&
          onlyStraightenChanged(last, previous) &&
          onlyStraightenChanged(previous, next)
        ) {
          return items;
        }
        return [...items.slice(-(HISTORY_LIMIT - 1)), previous];
      });
      setFuture([]);
      updateEditor(next);
      setStatus(null);
    },
    [updateEditor]
  );

  const undo = useCallback(() => {
    const previous = past[past.length - 1];
    if (!previous) return;
    setPast(past.slice(0, -1));
    setFuture([editorRef.current, ...future].slice(0, HISTORY_LIMIT));
    updateEditor(previous);
    setStatus(null);
  }, [past, future, updateEditor]);

  const redo = useCallback(() => {
    const next = future[0];
    if (!next) return;
    setFuture(future.slice(1));
    setPast((items) => [
      ...items.slice(-(HISTORY_LIMIT - 1)),
      editorRef.current,
    ]);
    updateEditor(next);
    setStatus(null);
  }, [future, updateEditor]);

  useEffect(() => {
    return () => {
      engine.dispose();
    };
  }, [engine]);

  useEffect(() => {
    return () => {
      if (doc) closeCropPreview(doc.preview);
    };
  }, [doc]);

  const acceptFile = useCallback(
    async (file: File) => {
      const mime = inferMime(file);
      if (!mime) {
        setError("Choose a PNG, JPG, or WebP image.");
        return;
      }
      const token = openTokenRef.current + 1;
      openTokenRef.current = token;
      setLoading(true);
      setError(null);
      setPasteHint(null);
      setStatus(null);
      setExporting(false);

      try {
        const opened = await engine.open(file);
        if (token !== openTokenRef.current) {
          closeCropPreview(opened.preview);
          return;
        }
        const nextDoc: CropDocument = {
          file,
          name: file.name || `pasted-image.${IMAGE_FORMATS[mime].ext}`,
          size: file.size,
          width: opened.width,
          height: opened.height,
          preview: opened.preview,
        };
        docEpochRef.current += 1;
        const nextEditor = initialEditor(opened.width, opened.height);
        editorRef.current = nextEditor;
        setEditor(nextEditor);
        setPast([]);
        setFuture([]);
        setDoc(nextDoc);
        setFormat(mime);
        setQuality(0.92);
        setBackground("#ffffff");
        setZoom(1);
        setPan({ x: 0, y: 0 });
        setFileNameBase(
          sanitizeCropBaseName(`${safeBaseName(nextDoc.name)}-cropped`)
        );
        setEstimateState(null);
        setStatus(null);
        setLoading(false);
      } catch (err) {
        if (token !== openTokenRef.current) return;
        setError(describeCropError(err, "This image could not be opened."));
        setLoading(false);
      }
    },
    [engine]
  );

  const clearAll = useCallback(() => {
    openTokenRef.current += 1;
    docEpochRef.current += 1;
    engine.dispose();
    setDoc(null);
    setLoading(false);
    setExporting(false);
    setError(null);
    setPasteHint(null);
    setStatus(null);
    setEstimateState(null);
    setDragging(false);
    dragRef.current = null;
    pinchRef.current = null;
    pointersRef.current.clear();
  }, [engine]);

  const cancelLoading = useCallback(() => {
    openTokenRef.current += 1;
    engine.dispose();
    setLoading(false);
    setError(null);
  }, [engine]);

  const cancelExport = useCallback(() => {
    docEpochRef.current += 1;
    engine.dispose();
    setExporting(false);
    setStatus(null);
  }, [engine]);

  usePendingInput(pendingKey, (files) => {
    const file = files[0];
    if (file) void acceptFile(file);
  });

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) return;
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (!isSupportedPastedType(item.type)) continue;
        const file = item.getAsFile();
        if (!file) continue;
        event.preventDefault();
        void acceptFile(file);
        return;
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptFile]);

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void acceptFile(file);
  };

  const pasteFromClipboard = async () => {
    setPasteHint(null);
    try {
      if (!navigator.clipboard?.read) {
        throw new Error("Clipboard API unavailable");
      }
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((entry) => isSupportedPastedType(entry));
        if (!type) continue;
        const blob = await item.getType(type);
        const extension =
          type === "image/png"
            ? "png"
            : type === "image/webp"
              ? "webp"
              : "jpg";
        const file = new File([blob], `pasted-image.${extension}`, { type });
        await acceptFile(file);
        return;
      }
      setPasteHint(
        "No image was found on the clipboard. Copy an image, then press Ctrl+V or ⌘V."
      );
    } catch {
      setPasteHint(
        "Clipboard access was blocked. Press Ctrl+V or ⌘V on this page to paste an image."
      );
    }
  };

  const onDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) void acceptFile(file);
  };

  const onDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.types.includes("Files")) return;
    event.preventDefault();
    setDragActive(true);
  };

  const onDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setDragActive(false);
  };

  const resetEditor = () => {
    if (!doc) return;
    applyEditor(initialEditor(doc.width, doc.height));
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const selectAspect = (id: string) => {
    if (!doc) return;
    const ratio =
      id === "custom"
        ? ratioForAspect("custom", editor.customRatioW, editor.customRatioH)
        : CROP_ASPECTS.find((option) => option.id === id)?.ratio ?? null;
    let nextCircle = editor.circle;
    if (id === "free" || id === "custom") nextCircle = false;
    else if (ratio && Math.abs(ratio - 1) > 0.001) nextCircle = false;
    const nextCrop = ratio
      ? applyAspectRatio(editor.crop, outSize, ratio)
      : constrainCrop(editor.crop, outSize);
    applyEditor({
      ...editor,
      aspectId: id,
      circle: nextCircle,
      crop: nextCrop,
    });
  };

  const setCustomRatio = (widthValue: number, heightValue: number) => {
    if (!doc) return;
    const nextW = clampNumber(Math.round(widthValue), 1, 1000);
    const nextH = clampNumber(Math.round(heightValue), 1, 1000);
    const ratio = nextW / nextH;
    let nextCircle = editor.circle;
    if (nextCircle && Math.abs(ratio - 1) > 0.001) nextCircle = false;
    const nextCrop =
      editor.aspectId === "custom"
        ? applyAspectRatio(editor.crop, outSize, ratio)
        : editor.crop;
    applyEditor({
      ...editor,
      customRatioW: nextW,
      customRatioH: nextH,
      circle: nextCircle,
      crop: nextCrop,
    });
  };

  const setCropX = (value: number) => {
    if (!doc) return;
    const nextCrop = moveCrop(
      editor.crop,
      Math.round(value) - editor.crop.x,
      0,
      outSize
    );
    applyEditor({ ...editor, crop: nextCrop });
  };

  const setCropY = (value: number) => {
    if (!doc) return;
    const nextCrop = moveCrop(
      editor.crop,
      0,
      Math.round(value) - editor.crop.y,
      outSize
    );
    applyEditor({ ...editor, crop: nextCrop });
  };

  const setCropWidth = (value: number) => {
    if (!doc) return;
    const width = Math.max(1, Math.round(value));
    const pointer = activeRatio
      ? {
          x: editor.crop.x + width,
          y: editor.crop.y + width / activeRatio,
        }
      : { x: editor.crop.x + width, y: editor.crop.y + editor.crop.height };
    const nextCrop = resizeCropFromHandle(
      editor.crop,
      "se",
      pointer,
      outSize,
      activeRatio
    );
    applyEditor({ ...editor, crop: nextCrop });
  };

  const setCropHeight = (value: number) => {
    if (!doc) return;
    const height = Math.max(1, Math.round(value));
    const pointer = activeRatio
      ? {
          x: editor.crop.x + height * activeRatio,
          y: editor.crop.y + height,
        }
      : { x: editor.crop.x + editor.crop.width, y: editor.crop.y + height };
    const nextCrop = resizeCropFromHandle(
      editor.crop,
      "se",
      pointer,
      outSize,
      activeRatio
    );
    applyEditor({ ...editor, crop: nextCrop });
  };

  const rotateBy = (direction: 1 | -1) => {
    if (!doc) return;
    let nextTransform = editor.transform;
    let nextCrop = editor.crop;
    let workingBounds = outSize;
    const turns = direction === 1 ? 1 : 3;
    for (let index = 0; index < turns; index += 1) {
      nextTransform = rotateTransformClockwise(nextTransform);
      nextCrop = rotateCropClockwise(nextCrop, workingBounds);
      workingBounds = {
        width: workingBounds.height,
        height: workingBounds.width,
      };
    }
    const nextBounds = calculateTransformedSize(
      doc.width,
      doc.height,
      nextTransform
    );
    nextCrop = activeRatio
      ? applyAspectRatio(nextCrop, nextBounds, activeRatio)
      : constrainCrop(nextCrop, nextBounds);
    applyEditor({ ...editor, transform: nextTransform, crop: nextCrop });
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const flipHorizontal = () => {
    if (!doc) return;
    applyEditor({
      ...editor,
      transform: { ...editor.transform, flipH: !editor.transform.flipH },
    });
  };

  const flipVertical = () => {
    if (!doc) return;
    applyEditor({
      ...editor,
      transform: { ...editor.transform, flipV: !editor.transform.flipV },
    });
  };

  const toggleCircle = () => {
    if (!doc) return;
    if (editor.circle) {
      applyEditor({ ...editor, circle: false });
    } else {
      applyEditor({
        ...editor,
        circle: true,
        aspectId: "1:1",
        customRatioW: editor.customRatioW,
        customRatioH: editor.customRatioH,
        crop: applyAspectRatio(editor.crop, outSize, 1),
      });
    }
  };

  const handleStraighten = (value: number) => {
    if (!doc) return;
    const straighten = clampNumber(
      Math.round(value * 2) / 2,
      MIN_STRAIGHTEN,
      MAX_STRAIGHTEN
    );
    const nextTransform = { ...editor.transform, straighten };
    const nextBounds = calculateTransformedSize(
      doc.width,
      doc.height,
      nextTransform
    );
    let nextCrop = constrainCrop(editor.crop, nextBounds);
    if (!cropsEqual(nextCrop, editor.crop) && activeRatio) {
      nextCrop = applyAspectRatio(nextCrop, nextBounds, activeRatio);
    }
    applyEditor({ ...editor, transform: nextTransform, crop: nextCrop });
  };

  const estimateSignature = useMemo(() => {
    if (!doc) return "";
    return [
      doc.width,
      doc.height,
      editor.crop.x,
      editor.crop.y,
      editor.crop.width,
      editor.crop.height,
      editor.transform.rotation,
      editor.transform.straighten,
      editor.transform.flipH ? 1 : 0,
      editor.transform.flipV ? 1 : 0,
      editor.circle ? 1 : 0,
      format,
      format === "image/png" ? "" : quality.toFixed(2),
      format === "image/jpeg" ? background : "",
    ].join("|");
  }, [doc, editor, format, quality, background]);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void estimateCropSize({
        sourceWidth: doc.width,
        sourceHeight: doc.height,
        preview: doc.preview,
        transform: editor.transform,
        crop: editor.crop,
        circle: editor.circle,
        mime: format,
        quality,
        background,
      })
        .then((bytes) => {
          if (!cancelled) {
            setEstimateState({ signature: estimateSignature, bytes });
          }
        })
        .catch(() => {
          if (!cancelled) setEstimateState(null);
        });
    }, 220);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    doc,
    editor.transform,
    editor.crop,
    editor.circle,
    format,
    quality,
    background,
    estimateSignature,
  ]);

  const estimate =
    estimateState && estimateState.signature === estimateSignature
      ? estimateState.bytes
      : null;

  const exportCrop = async () => {
    if (!doc || exporting) return;
    setExporting(true);
    setError(null);
    setStatus(null);
    const session = docEpochRef.current;
    const snapshot = editorRef.current;
    try {
      const blob = await engine.export(doc.file, {
        sourceWidth: doc.width,
        sourceHeight: doc.height,
        transform: snapshot.transform,
        crop: snapshot.crop,
        circle: snapshot.circle,
        mime: format,
        quality,
        background,
      });
      if (docEpochRef.current !== session) return;
      const fileName = cropOutputFileName(fileNameBase, doc.name, format);
      downloadBlob(blob, fileName);
      setStatus(`Saved ${fileName} · ${formatBytes(blob.size)}`);
    } catch (err) {
      if (docEpochRef.current === session) {
        setError(describeCropError(err, "Could not crop this image."));
      }
    } finally {
      if (docEpochRef.current === session) setExporting(false);
    }
  };

  useEffect(() => {
    const node = stageRef.current;
    if (!doc || !node) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      setStageSize((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height }
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [doc]);

  const view = useMemo<ViewState>(() => {
    if (!doc || stageSize.width < 1 || stageSize.height < 1) {
      return {
        width: stageSize.width,
        height: stageSize.height,
        fitScale: 1,
        viewScale: 1,
        offsetX: 0,
        offsetY: 0,
      };
    }
    const availableWidth = Math.max(1, stageSize.width - STAGE_PADDING * 2);
    const availableHeight = Math.max(1, stageSize.height - STAGE_PADDING * 2);
    const fitScale = Math.max(
      0.01,
      Math.min(availableWidth / outSize.width, availableHeight / outSize.height)
    );
    const viewScale = fitScale * zoom;
    return {
      width: stageSize.width,
      height: stageSize.height,
      fitScale,
      viewScale,
      offsetX: stageSize.width / 2 + pan.x - (outSize.width * viewScale) / 2,
      offsetY: stageSize.height / 2 + pan.y - (outSize.height * viewScale) / 2,
    };
  }, [
    doc,
    stageSize.width,
    stageSize.height,
    outSize.width,
    outSize.height,
    zoom,
    pan.x,
    pan.y,
  ]);

  const selectionRect = useMemo(
    () => ({
      x: view.offsetX + editor.crop.x * view.viewScale,
      y: view.offsetY + editor.crop.y * view.viewScale,
      width: editor.crop.width * view.viewScale,
      height: editor.crop.height * view.viewScale,
    }),
    [view, editor.crop]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !doc || view.width < 1 || view.height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.max(1, Math.round(view.width * dpr));
    const pixelHeight = Math.max(1, Math.round(view.height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, view.width, view.height);
    ctx.save();
    ctx.translate(view.offsetX, view.offsetY);
    ctx.scale(view.viewScale, view.viewScale);
    ctx.translate(outSize.width / 2, outSize.height / 2);
    ctx.rotate((editor.transform.straighten * Math.PI) / 180);
    ctx.scale(editor.transform.flipH ? -1 : 1, editor.transform.flipV ? -1 : 1);
    ctx.rotate((editor.transform.rotation * Math.PI) / 180);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      doc.preview,
      -doc.width / 2,
      -doc.height / 2,
      doc.width,
      doc.height
    );
    ctx.restore();
  }, [doc, editor.transform, outSize.width, outSize.height, view]);

  useEffect(() => {
    const node = stageRef.current;
    if (!doc || !node) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (view.width < 1 || view.height < 1) return;
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      const factor = Math.exp(-delta * 0.0015);
      const nextZoom = clampNumber(zoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (Math.abs(nextZoom - zoom) < 0.0001) return;
      const rect = node.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const scale0 = view.fitScale * zoom;
      const relX = (localX - view.width / 2 - pan.x) / scale0;
      const relY = (localY - view.height / 2 - pan.y) / scale0;
      const scale1 = view.fitScale * nextZoom;
      setZoom(nextZoom);
      setPan(
        clampPan(
          {
            x: localX - view.width / 2 - relX * scale1,
            y: localY - view.height / 2 - relY * scale1,
          },
          outSize.width,
          outSize.height,
          scale1,
          view.width,
          view.height
        )
      );
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [
    doc,
    zoom,
    pan.x,
    pan.y,
    view,
    outSize.width,
    outSize.height,
  ]);

  const zoomAtCenter = (factor: number) => {
    const nextZoom = clampNumber(zoom * factor, MIN_ZOOM, MAX_ZOOM);
    if (Math.abs(nextZoom - zoom) < 0.0001) return;
    const scale1 = view.fitScale * nextZoom;
    setZoom(nextZoom);
    setPan(
      clampPan(
        {
          x: pan.x * (nextZoom / zoom),
          y: pan.y * (nextZoom / zoom),
        },
        outSize.width,
        outSize.height,
        scale1,
        view.width,
        view.height
      )
    );
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const clientToStage = (clientX: number, clientY: number) => {
    const node = stageRef.current;
    if (!node) return { x: 0, y: 0 };
    const rect = node.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const clientToImage = (clientX: number, clientY: number) => {
    const local = clientToStage(clientX, clientY);
    return {
      x: (local.x - view.offsetX) / Math.max(view.viewScale, 0.0001),
      y: (local.y - view.offsetY) / Math.max(view.viewScale, 0.0001),
    };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!doc) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (pointersRef.current.size === 2) {
      const points = Array.from(pointersRef.current.values());
      const [a, b] = points;
      const mid = clientToStage((a.x + b.x) / 2, (a.y + b.y) / 2);
      dragRef.current = null;
      setDragging(false);
      pinchRef.current = {
        initialDistance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        initialMid: mid,
        startZoom: zoom,
        startPan: pan,
        fitScale: view.fitScale,
        imageWidth: outSize.width,
        imageHeight: outSize.height,
      };
      return;
    }
    if (pointersRef.current.size > 2) return;

    const local = clientToStage(event.clientX, event.clientY);
    const imagePoint = clientToImage(event.clientX, event.clientY);
    let mode: DragState["mode"] = "pan";
    let handle: CropHandle | undefined;

    for (const candidate of HANDLES) {
      const position = handlePosition(candidate, selectionRect);
      if (
        Math.hypot(local.x - position.x, local.y - position.y) <=
        HANDLE_HIT_RADIUS
      ) {
        mode = "resize";
        handle = candidate;
        break;
      }
    }

    if (
      mode === "pan" &&
      local.x >= selectionRect.x &&
      local.x <= selectionRect.x + selectionRect.width &&
      local.y >= selectionRect.y &&
      local.y <= selectionRect.y + selectionRect.height
    ) {
      mode = "move";
    }

    dragRef.current = {
      pointerId: event.pointerId,
      mode,
      handle,
      startCrop: editorRef.current.crop,
      startPoint: imagePoint,
      startPan: pan,
      startClientX: event.clientX,
      startClientY: event.clientY,
      before: editorRef.current,
      changed: false,
    };
    setDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!doc) return;
    if (pointersRef.current.has(event.pointerId)) {
      pointersRef.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
    }

    const pinch = pinchRef.current;
    if (pinch && pointersRef.current.size >= 2) {
      const points = Array.from(pointersRef.current.values());
      const [a, b] = points;
      const distance = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const mid = clientToStage((a.x + b.x) / 2, (a.y + b.y) / 2);
      const nextZoom = clampNumber(
        pinch.startZoom * (distance / pinch.initialDistance),
        MIN_ZOOM,
        MAX_ZOOM
      );
      const startScale = pinch.fitScale * pinch.startZoom;
      const nextScale = pinch.fitScale * nextZoom;
      const relX =
        (pinch.initialMid.x - view.width / 2 - pinch.startPan.x) / startScale;
      const relY =
        (pinch.initialMid.y - view.height / 2 - pinch.startPan.y) / startScale;
      setZoom(nextZoom);
      setPan(
        clampPan(
          {
            x: mid.x - view.width / 2 - relX * nextScale,
            y: mid.y - view.height / 2 - relY * nextScale,
          },
          outSize.width,
          outSize.height,
          nextScale,
          view.width,
          view.height
        )
      );
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (drag.mode === "pan") {
      setPan(
        clampPan(
          {
            x: drag.startPan.x + (event.clientX - drag.startClientX),
            y: drag.startPan.y + (event.clientY - drag.startClientY),
          },
          outSize.width,
          outSize.height,
          view.viewScale,
          view.width,
          view.height
        )
      );
      return;
    }

    const point = clientToImage(event.clientX, event.clientY);
    const dx = point.x - drag.startPoint.x;
    const dy = point.y - drag.startPoint.y;
    const nextCrop =
      drag.mode === "move"
        ? moveCrop(drag.startCrop, dx, dy, outSize)
        : resizeCropFromHandle(
            drag.startCrop,
            drag.handle ?? "se",
            point,
            outSize,
            activeRatio
          );

    if (!cropsEqual(nextCrop, editorRef.current.crop)) {
      drag.changed = true;
      updateEditor({ ...drag.before, crop: nextCrop });
      setStatus(null);
    }
  };

  const finishDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (pinchRef.current) {
      if (pointersRef.current.size < 2) {
        pinchRef.current = null;
        dragRef.current = null;
        setDragging(false);
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (
      drag.changed &&
      !editorsEqual(drag.before, editorRef.current)
    ) {
      setPast((items) => [
        ...items.slice(-(HISTORY_LIMIT - 1)),
        drag.before,
      ]);
      setFuture([]);
    }
    dragRef.current = null;
    setDragging(false);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target) || !doc) return;
      const key = event.key.toLowerCase();
      const mod = event.metaKey || event.ctrlKey;
      if (mod && key === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "y") {
        event.preventDefault();
        redo();
        return;
      }
      const current = editorRef.current;
      const bounds = calculateTransformedSize(
        doc.width,
        doc.height,
        current.transform
      );
      const step = event.shiftKey ? 10 : 1;
      const direction =
        event.key === "ArrowLeft"
          ? "left"
          : event.key === "ArrowRight"
            ? "right"
            : event.key === "ArrowUp"
              ? "up"
              : event.key === "ArrowDown"
                ? "down"
                : null;
      if (!direction) return;
      event.preventDefault();
      applyEditor({
        ...current,
        crop: nudgeCrop(current.crop, direction, step, bounds),
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, applyEditor, redo, undo]);

  const formatMeta = IMAGE_FORMATS[format];
  const outputExtension = formatMeta.ext;
  const canUndo = past.length > 0;
  const canRedo = future.length > 0;

  if (!doc) {
    return (
      <div
        className={`cropper-shell${dragActive ? " cropper-shell-dragging" : ""}`}
        data-image-dropzone="true"
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        {error && (
          <div className="cropper-alert cropper-alert-error" role="alert">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{error}</span>
            <button
              type="button"
              className="cropper-alert-dismiss"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="bento-card cropper-empty">
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_IMAGE_TYPES}
            className="sr-only"
            onChange={handleInputChange}
            aria-label="Choose an image to crop"
          />
          <div
            className={`cropper-dropzone${dragActive ? " cropper-dropzone-active" : ""}`}
          >
            <div className="cropper-dropzone-icon" aria-hidden="true">
              {loading ? (
                <Loader2 size={28} className="animate-spin" />
              ) : (
                <Crop size={28} />
              )}
            </div>
            <div className="cropper-empty-copy">
              <h2 className="cropper-empty-title">
                {loading ? "Reading your image…" : "Drop an image to crop"}
              </h2>
              <p className="cropper-empty-text">
                PNG, JPG or WebP. Paste from the clipboard with Ctrl+V / ⌘V, or
                drop a file anywhere in this card.
              </p>
            </div>
            {loading && (
              <div
                className="cropper-progress"
                role="progressbar"
                aria-label="Reading image"
              >
                <span />
              </div>
            )}
            <div className="cropper-empty-actions">
              <button
                type="button"
                className={primaryButton}
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                <Upload size={15} aria-hidden="true" />
                Choose image
              </button>
              <button
                type="button"
                className={secondaryButton}
                onClick={() => void pasteFromClipboard()}
                disabled={loading}
              >
                <ClipboardPaste size={15} aria-hidden="true" />
                Paste image
              </button>
              {loading && (
                <button
                  type="button"
                  className={secondaryButton}
                  onClick={cancelLoading}
                >
                  Cancel
                </button>
              )}
            </div>
            {pasteHint && (
              <p className="cropper-empty-hint" role="status">
                {pasteHint}
              </p>
            )}
            <p className="cropper-empty-privacy">
              <Check size={14} aria-hidden="true" />
              Processed entirely in your browser. Your image never leaves this
              device.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleList: CropHandle[] = HANDLES;
  const dimPath = editor.circle
    ? (() => {
        const cx = selectionRect.x + selectionRect.width / 2;
        const cy = selectionRect.y + selectionRect.height / 2;
        const rx = Math.max(0.5, selectionRect.width / 2);
        const ry = Math.max(0.5, selectionRect.height / 2);
        return `M0 0 H${view.width} V${view.height} H0 Z M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${rx * 2} 0 a${rx} ${ry} 0 1 0 ${-rx * 2} 0 Z`;
      })()
    : `M0 0 H${view.width} V${view.height} H0 Z M${selectionRect.x} ${selectionRect.y} H${selectionRect.x + selectionRect.width} V${selectionRect.y + selectionRect.height} H${selectionRect.x} Z`;
  const thirdX1 = selectionRect.x + selectionRect.width / 3;
  const thirdX2 = selectionRect.x + (selectionRect.width * 2) / 3;
  const thirdY1 = selectionRect.y + selectionRect.height / 3;
  const thirdY2 = selectionRect.y + (selectionRect.height * 2) / 3;

  return (
    <div
      className={`cropper-shell${dragActive ? " cropper-shell-dragging" : ""}`}
      data-image-dropzone="true"
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
    >
      {error && (
        <div className="cropper-alert cropper-alert-error" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{error}</span>
          <button
            type="button"
            className="cropper-alert-dismiss"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="cropper-workspace">
        <section className="bento-card cropper-stage-card" aria-label="Crop canvas">
          <div className="cropper-stage-head">
            <div className="cropper-file-meta">
              <span className="cropper-file-icon" aria-hidden="true">
                <ImageIcon size={16} />
              </span>
              <div className="min-w-0">
                <p className="cropper-file-name" title={doc.name}>
                  {doc.name}
                </p>
                <p className="cropper-file-sub">
                  {doc.width} × {doc.height} px · {formatBytes(doc.size)}
                </p>
              </div>
            </div>
            <div className="cropper-history">
              <button
                type="button"
                className={iconButton}
                onClick={undo}
                disabled={!canUndo}
                aria-label="Undo"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={iconButton}
                onClick={redo}
                disabled={!canRedo}
                aria-label="Redo"
                title="Redo (Ctrl+Shift+Z)"
              >
                <Redo2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={iconButton}
                onClick={resetEditor}
                aria-label="Reset crop and adjustments"
                title="Reset"
              >
                <RefreshCw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={iconButton}
                onClick={clearAll}
                aria-label="Choose a different image"
                title="Choose a different image"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            className={`cropper-stage${dragging ? " cropper-stage-dragging" : ""}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            tabIndex={0}
            role="group"
            aria-label="Image crop stage. Use arrow keys to nudge the crop, Shift plus arrow keys to move it 10 pixels. Scroll or pinch to zoom."
          >
            <canvas ref={canvasRef} className="cropper-canvas" />

            {view.width > 0 && view.height > 0 && (
              <>
                <svg
                  className="cropper-dim"
                  viewBox={`0 0 ${view.width} ${view.height}`}
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    className="cropper-dim-path"
                    d={dimPath}
                    fillRule="evenodd"
                    clipRule="evenodd"
                  />
                  {!editor.circle && (
                    <g className="cropper-grid">
                      <line
                        x1={thirdX1}
                        y1={selectionRect.y}
                        x2={thirdX1}
                        y2={selectionRect.y + selectionRect.height}
                      />
                      <line
                        x1={thirdX2}
                        y1={selectionRect.y}
                        x2={thirdX2}
                        y2={selectionRect.y + selectionRect.height}
                      />
                      <line
                        x1={selectionRect.x}
                        y1={thirdY1}
                        x2={selectionRect.x + selectionRect.width}
                        y2={thirdY1}
                      />
                      <line
                        x1={selectionRect.x}
                        y1={thirdY2}
                        x2={selectionRect.x + selectionRect.width}
                        y2={thirdY2}
                      />
                    </g>
                  )}
                </svg>

                <div
                  className={`cropper-selection${editor.circle ? " cropper-selection-circle" : ""}`}
                  style={{
                    left: selectionRect.x,
                    top: selectionRect.y,
                    width: selectionRect.width,
                    height: selectionRect.height,
                  }}
                  aria-hidden="true"
                />

                {handleList.map((handle) => {
                  const position = handlePosition(handle, selectionRect);
                  return (
                    <span
                      key={handle}
                      className={`cropper-handle cropper-handle-${handle}`}
                      style={{ left: position.x, top: position.y }}
                      aria-hidden="true"
                    />
                  );
                })}

                <div className="cropper-size-badge" aria-live="polite">
                  {editor.crop.width} × {editor.crop.height} px
                </div>
              </>
            )}

            {loading && (
              <div className="cropper-stage-loading" role="status">
                <div className="cropper-stage-loading-row">
                  <Loader2
                    size={22}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Reading image…</span>
                </div>
                <div className="cropper-progress" aria-hidden="true">
                  <span />
                </div>
                <button
                  type="button"
                  className="cropper-stage-cancel"
                  onClick={cancelLoading}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="cropper-stage-foot">
            <div className="cropper-zoom">
              <button
                type="button"
                className={iconButton}
                onClick={() => zoomAtCenter(1 / 1.25)}
                disabled={zoom <= MIN_ZOOM + 0.001}
                aria-label="Zoom out"
              >
                <ZoomOut size={15} aria-hidden="true" />
              </button>
              <span className="cropper-zoom-value" aria-live="polite">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                className={iconButton}
                onClick={() => zoomAtCenter(1.25)}
                disabled={zoom >= MAX_ZOOM - 0.001}
                aria-label="Zoom in"
              >
                <ZoomIn size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={iconButton}
                onClick={resetView}
                aria-label="Fit image to stage"
                title="Fit to view"
              >
                <Maximize size={15} aria-hidden="true" />
              </button>
            </div>
            <p className="cropper-hint">
              Drag inside the frame to move · drag handles to resize · drag
              outside to pan · scroll or pinch to zoom
            </p>
          </div>

          <div className="cropper-mobile-toolbar" aria-label="Quick adjustments">
            <button
              type="button"
              className={secondaryButton}
              onClick={() => rotateBy(-1)}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Left</span>
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => rotateBy(1)}
            >
              <RotateCw size={15} aria-hidden="true" />
              <span>Right</span>
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={flipHorizontal}
              aria-label="Flip horizontally"
            >
              <FlipHorizontal2 size={15} aria-hidden="true" />
              <span>Flip H</span>
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={flipVertical}
              aria-label="Flip vertically"
            >
              <FlipVertical2 size={15} aria-hidden="true" />
              <span>Flip V</span>
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={undo}
              disabled={!canUndo}
              aria-label="Undo"
            >
              <Undo2 size={15} aria-hidden="true" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              className={secondaryButton}
              onClick={redo}
              disabled={!canRedo}
              aria-label="Redo"
            >
              <Redo2 size={15} aria-hidden="true" />
              <span>Redo</span>
            </button>
          </div>
        </section>

        <aside className="cropper-controls" aria-label="Crop controls">
          <section className="bento-card cropper-panel">
            <div className="cropper-panel-head">
              <h2 className={sectionTitle}>Crop selection</h2>
              <span className="cropper-panel-meta font-mono">
                {editor.crop.width} × {editor.crop.height}
              </span>
            </div>

            <div
              className="cropper-aspect-grid"
              role="group"
              aria-label="Aspect ratio"
            >
              {CROP_ASPECTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`cropper-chip${editor.aspectId === option.id ? " cropper-chip-active" : ""}`}
                  aria-pressed={editor.aspectId === option.id}
                  onClick={() => selectAspect(option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {editor.aspectId === "custom" && (
              <div className="cropper-custom-ratio">
                <span className={sectionTitle}>Custom ratio</span>
                <div className="cropper-custom-ratio-row">
                  <CommitNumberInput
                    id="crop-ratio-w"
                    label="W"
                    value={editor.customRatioW}
                    min={1}
                    max={1000}
                    onCommit={(value) => setCustomRatio(value, editor.customRatioH)}
                  />
                  <span className="cropper-ratio-colon" aria-hidden="true">
                    :
                  </span>
                  <CommitNumberInput
                    id="crop-ratio-h"
                    label="H"
                    value={editor.customRatioH}
                    min={1}
                    max={1000}
                    onCommit={(value) => setCustomRatio(editor.customRatioW, value)}
                  />
                </div>
              </div>
            )}

            <div className="cropper-xywh-grid">
              <CommitNumberInput
                id="crop-x"
                label="X"
                value={editor.crop.x}
                min={0}
                max={Math.max(0, outSize.width - editor.crop.width)}
                onCommit={setCropX}
                suffix="px"
              />
              <CommitNumberInput
                id="crop-y"
                label="Y"
                value={editor.crop.y}
                min={0}
                max={Math.max(0, outSize.height - editor.crop.height)}
                onCommit={setCropY}
                suffix="px"
              />
              <CommitNumberInput
                id="crop-w"
                label="W"
                value={editor.crop.width}
                min={1}
                max={outSize.width}
                onCommit={setCropWidth}
                suffix="px"
              />
              <CommitNumberInput
                id="crop-h"
                label="H"
                value={editor.crop.height}
                min={1}
                max={outSize.height}
                onCommit={setCropHeight}
                suffix="px"
              />
            </div>
          </section>

          <section className="bento-card cropper-panel">
            <div className="cropper-panel-head">
              <h2 className={sectionTitle}>Adjust</h2>
              <button
                type="button"
                className="cropper-text-button"
                onClick={resetEditor}
              >
                Reset all
              </button>
            </div>

            <div className="cropper-tool-grid">
              <button
                type="button"
                className="cropper-tool-btn"
                onClick={() => rotateBy(-1)}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Rotate left
              </button>
              <button
                type="button"
                className="cropper-tool-btn"
                onClick={() => rotateBy(1)}
              >
                <RotateCw size={15} aria-hidden="true" />
                Rotate right
              </button>
              <button
                type="button"
                className={`cropper-tool-btn${editor.transform.flipH ? " cropper-tool-btn-active" : ""}`}
                aria-pressed={editor.transform.flipH}
                onClick={flipHorizontal}
              >
                <FlipHorizontal2 size={15} aria-hidden="true" />
                Flip horizontal
              </button>
              <button
                type="button"
                className={`cropper-tool-btn${editor.transform.flipV ? " cropper-tool-btn-active" : ""}`}
                aria-pressed={editor.transform.flipV}
                onClick={flipVertical}
              >
                <FlipVertical2 size={15} aria-hidden="true" />
                Flip vertical
              </button>
            </div>

            <div className="cropper-slider-block">
              <div className="cropper-slider-head">
                <label htmlFor="crop-straighten">Straighten</label>
                <span className="font-mono">
                  {editor.transform.straighten.toFixed(1)}°
                </span>
              </div>
              <input
                id="crop-straighten"
                type="range"
                min={MIN_STRAIGHTEN}
                max={MAX_STRAIGHTEN}
                step={0.5}
                value={editor.transform.straighten}
                onChange={(event) => handleStraighten(Number(event.target.value))}
                className="cropper-slider"
              />
              <div className="cropper-slider-ends" aria-hidden="true">
                <span>{MIN_STRAIGHTEN}°</span>
                <span>0°</span>
                <span>+{MAX_STRAIGHTEN}°</span>
              </div>
            </div>

            <button
              type="button"
              className={`cropper-toggle${editor.circle ? " cropper-toggle-active" : ""}`}
              aria-pressed={editor.circle}
              onClick={toggleCircle}
            >
              <Circle size={16} aria-hidden="true" />
              <span className="cropper-toggle-copy">
                <span>Circle mask</span>
                <span className="cropper-toggle-note">
                  Clips to a circle and locks the ratio to 1:1.
                </span>
              </span>
            </button>
          </section>

          <section className="bento-card cropper-panel">
            <div className="cropper-panel-head">
              <h2 className={sectionTitle}>Export</h2>
              <span className="cropper-panel-meta font-mono">
                {editor.crop.width} × {editor.crop.height} px
              </span>
            </div>

            <div
              className="cropper-segment"
              role="group"
              aria-label="Output format"
            >
              {(["image/png", "image/jpeg", "image/webp"] as ImageMime[]).map(
                (mime) => (
                  <button
                    key={mime}
                    type="button"
                    className={`cropper-chip${format === mime ? " cropper-chip-active" : ""}`}
                    aria-pressed={format === mime}
                    onClick={() => setFormat(mime)}
                  >
                    {IMAGE_FORMATS[mime].label}
                  </button>
                )
              )}
            </div>

            {formatMeta.supportsQuality && (
              <div className="cropper-slider-block">
                <div className="cropper-slider-head">
                  <label htmlFor="crop-quality">Quality</label>
                  <span className="font-mono">{Math.round(quality * 100)}%</span>
                </div>
                <input
                  id="crop-quality"
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.01}
                  value={quality}
                  onChange={(event) =>
                    setQuality(Number(event.target.value))
                  }
                  className="cropper-slider"
                />
              </div>
            )}

            {format === "image/jpeg" && (
              <div className="cropper-color-field">
                <label htmlFor="crop-background">JPG background</label>
                <div className="cropper-color-row">
                  <input
                    id="crop-background"
                    type="color"
                    value={background}
                    onChange={(event) => setBackground(event.target.value)}
                    className="cropper-color-input"
                  />
                  <span className="font-mono text-xs uppercase">
                    {background}
                  </span>
                </div>
              </div>
            )}

            <div className="cropper-filename-field">
              <label htmlFor="crop-filename">File name</label>
              <div className="cropper-filename">
                <input
                  id="crop-filename"
                  type="text"
                  value={fileNameBase}
                  onChange={(event) => setFileNameBase(event.target.value)}
                  className={inputClass}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="cropped-image"
                />
                <span className="cropper-filename-ext font-mono">
                  .{outputExtension}
                </span>
              </div>
            </div>

            <div className="cropper-estimate">
              <span>Estimated size</span>
              <span className="font-mono">
                {estimate === null ? "Calculating…" : `~${formatBytes(estimate)}`}
              </span>
            </div>

            <button
              type="button"
              className="cropper-download"
              onClick={() => void exportCrop()}
              disabled={exporting || loading}
            >
              {exporting ? (
                <Loader2 size={16} className="animate-spin" aria-hidden="true" />
              ) : (
                <Download size={16} aria-hidden="true" />
              )}
              {exporting ? "Preparing image…" : `Download ${formatMeta.label}`}
            </button>

            {exporting && (
              <button
                type="button"
                className="cropper-text-button cropper-cancel-export"
                onClick={cancelExport}
              >
                Cancel export
              </button>
            )}

            {status && (
              <p className="cropper-status" role="status">
                <Check size={14} aria-hidden="true" />
                {status}
              </p>
            )}
          </section>
        </aside>
      </div>

      <div className="cropper-mobile-bar">
        <div className="cropper-mobile-bar-meta">
          <p className="font-mono">
            {editor.crop.width} × {editor.crop.height} px
          </p>
          <p>
            {formatMeta.label}
            {estimate !== null ? ` · ~${formatBytes(estimate)}` : ""}
          </p>
        </div>
        <button
          type="button"
          className="cropper-download cropper-mobile-download"
          onClick={() => void exportCrop()}
          disabled={exporting || loading}
        >
          {exporting ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Download size={16} aria-hidden="true" />
          )}
          {exporting ? "Preparing…" : "Download"}
        </button>
      </div>
    </div>
  );
}
