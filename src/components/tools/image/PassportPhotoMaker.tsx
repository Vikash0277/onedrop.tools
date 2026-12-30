"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Cropper, {
  getInitialCropFromCroppedAreaPixels,
  type Area,
  type MediaSize,
  type Size,
} from "react-easy-crop";
import {
  CircleCheck,
  CircleDashed,
  CircleX,
  Download,
  ExternalLink,
  FileImage,
  ImagePlus,
  Loader2,
  Lock,
  Printer,
  RotateCcw,
  ScanFace,
  Sparkles,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import {
  DEFAULT_PHOTO_BACKGROUND,
  PHOTO_BACKGROUND_SWATCHES,
  PHOTO_DPI,
  PHOTO_SIZE_PRESETS,
  getPhotoSizePreset,
  type PhotoSizePresetId,
} from "@/config/passportPhotoPresets";
import {
  DEFAULT_PRINT_SHEET_COUNT,
  EYE_LINE_FROM_HEAD_TOP,
  PHOTO_MAX_ZOOM,
  PHOTO_MIN_ZOOM,
  clamp,
  computeAutoAlign,
  computePrintSheetLayout,
  cropAreaSize,
  defaultCoverCrop,
  evaluateFramingChecks,
  faceGeometryFromLandmarks,
  normalizeRotation,
  presetPixelSize,
  type CropBox,
  type FaceAnalysisStatus,
  type FaceGeometry,
  type FramingCheck,
  type FramingCheckStatus,
  type PrintSheetPaper,
} from "@/lib/passportPhoto";
import {
  detectFaceLandmarks,
  segmentPersonMask,
  type PersonMask,
} from "@/lib/mediapipeClient";
import {
  encodePhotoUnderLimit,
  encodeSheet,
  loadImageFromUrl,
  renderCompositedSource,
  renderContainedPhoto,
  renderCroppedPhoto,
  renderPrintSheet,
} from "@/lib/passportPhotoRender";
import {
  ACCEPTED_IMAGE_TYPES,
  canvasToBlob,
  downloadBlob,
  formatBytes,
  loadImageFile,
  safeBaseName,
  type LoadedImage,
} from "@/lib/image";
import { usePendingInput } from "@/hooks/usePendingInput";
import { ImageDropzone } from "@/components/tools/image/ImageDropzone";
import {
  ErrorAlert,
  labelClass,
  primaryButton,
  secondaryButton,
} from "@/components/tools/image/ImageStudioKit";
import type { ToolComponentProps } from "@/components/tools/ToolRenderer";

const ROTATION_LIMIT = 45;
const MAX_INPUT_BYTES = 50 * 1024 * 1024;
const CONTAIN_MAX_ZOOM = 1.6;
const SECTION_TITLE =
  "text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]";

type ProcessedBackground = LoadedImage;

interface CropPixelsState {
  url: string;
  box: CropBox;
}

function statusLabel(status: FramingCheckStatus): string {
  switch (status) {
    case "pass":
      return "Passed";
    case "warn":
      return "Warning";
    case "fail":
      return "Needs adjustment";
    case "unknown":
      return "Not checked";
  }
}

function CheckItem({ check }: { check: FramingCheck }) {
  const tone =
    check.status === "pass"
      ? {
          box: "bg-[var(--success-soft)]",
          icon: "text-[var(--success)]",
          Icon: CircleCheck,
        }
      : check.status === "warn"
        ? {
            box: "bg-[var(--warning-soft)]",
            icon: "text-[var(--warning)]",
            Icon: TriangleAlert,
          }
        : check.status === "fail"
          ? {
              box: "bg-[var(--danger-soft)]",
              icon: "text-[var(--danger)]",
              Icon: CircleX,
            }
          : {
              box: "bg-[var(--bg-card)]",
              icon: "text-[var(--text-muted)]",
              Icon: CircleDashed,
            };
  const Icon = tone.Icon;
  return (
    <li
      className={`flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] p-2.5 ${tone.box}`}
    >
      <Icon
        className={`mt-0.5 h-4 w-4 shrink-0 ${tone.icon}`}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--text-primary)]">
          <span className="sr-only">{statusLabel(check.status)}: </span>
          {check.label}
        </p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {check.detail}
        </p>
      </div>
    </li>
  );
}

function FaceStatusBadge({ status }: { status: FaceAnalysisStatus }) {
  if (status === "idle") return null;
  const content =
    status === "ready" ? (
      <>
        <ScanFace className="h-3 w-3" aria-hidden="true" />
        <span>Face detected</span>
      </>
    ) : status === "loading" ? (
      <>
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        <span>Finding face…</span>
      </>
    ) : status === "none" ? (
      <>
        <TriangleAlert className="h-3 w-3" aria-hidden="true" />
        <span>No face found</span>
      </>
    ) : (
      <>
        <TriangleAlert className="h-3 w-3" aria-hidden="true" />
        <span>Face model unavailable</span>
      </>
    );
  const tone =
    status === "ready"
      ? "bg-[var(--success-soft)] text-[var(--success)]"
      : status === "none"
        ? "bg-[var(--warning-soft)] text-[var(--warning)]"
        : status === "error"
          ? "bg-[var(--danger-soft)] text-[var(--danger)]"
          : "bg-[var(--bg-card)] text-[var(--text-secondary)]";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${tone}`}
    >
      {content}
    </span>
  );
}

function SliderField({
  id,
  label,
  display,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          {display}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 w-full accent-[var(--accent-primary)]"
      />
    </div>
  );
}

export function PassportPhotoMaker({
  slug = "passport-photo-maker",
  preset,
}: Partial<ToolComponentProps> = {}) {
  const lockedPreset = preset?.kind === "photo-size" ? preset : null;
  const [presetId, setPresetId] = useState<PhotoSizePresetId>(
    lockedPreset?.presetId ?? "in"
  );
  const activePreset = getPhotoSizePreset(
    lockedPreset?.presetId ?? presetId
  );
  const maxKb = lockedPreset?.maxKb ?? activePreset.maxKb;
  const output = useMemo(() => presetPixelSize(activePreset), [activePreset]);
  const aspect = output.width / output.height;
  const isContain = activePreset.fit === "contain";

  const [source, setSource] = useState<LoadedImage | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadRunId = useRef(0);

  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [cropSize, setCropSize] = useState<Size | null>(null);
  const [cropPixels, setCropPixels] = useState<CropPixelsState | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const cropContainerRef = useRef<HTMLDivElement>(null);
  const mediaSizeRef = useRef<MediaSize | null>(null);
  const activeUrlRef = useRef<string | null>(null);

  const [backgroundMode, setBackgroundMode] = useState<string>("original");
  const [customColor, setCustomColor] = useState<string>(DEFAULT_PHOTO_BACKGROUND);
  const [processed, setProcessed] = useState<ProcessedBackground | null>(null);
  const processedRef = useRef<ProcessedBackground | null>(null);
  const processedColorRef = useRef<string | null>(null);
  const maskRef = useRef<PersonMask | null>(null);
  const backgroundModeRef = useRef("original");
  const [segBusy, setSegBusy] = useState(false);
  const segBusyRef = useRef(false);
  const [compBusy, setCompBusy] = useState(false);
  const compTimerRef = useRef<number | null>(null);
  const [bgError, setBgError] = useState<string | null>(null);
  const segRunId = useRef(0);
  const compRunId = useRef(0);

  const [face, setFace] = useState<FaceGeometry | null>(null);
  const [faceStatus, setFaceStatus] =
    useState<FaceAnalysisStatus>("idle");
  const faceRunId = useRef(0);

  const [format, setFormat] = useState<"jpg" | "png">("jpg");
  const [exportMode, setExportMode] = useState<"single" | "sheet">("single");
  const [sheetPaper, setSheetPaper] = useState<PrintSheetPaper>("4x6");
  const [sheetCount, setSheetCount] = useState(DEFAULT_PRINT_SHEET_COUNT);
  const [sheetCountDraft, setSheetCountDraft] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);

  const containCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source]
  );

  useEffect(
    () => () => {
      if (compTimerRef.current !== null) {
        window.clearTimeout(compTimerRef.current);
        compTimerRef.current = null;
      }
      if (processedRef.current) {
        URL.revokeObjectURL(processedRef.current.url);
        processedRef.current = null;
      }
    },
    []
  );

  const resetBackground = useCallback(() => {
    segRunId.current += 1;
    compRunId.current += 1;
    segBusyRef.current = false;
    maskRef.current = null;
    processedColorRef.current = null;
    backgroundModeRef.current = "original";
    if (compTimerRef.current !== null) {
      window.clearTimeout(compTimerRef.current);
      compTimerRef.current = null;
    }
    if (processedRef.current) {
      URL.revokeObjectURL(processedRef.current.url);
      processedRef.current = null;
    }
    setProcessed(null);
    setBackgroundMode("original");
    setCustomColor(DEFAULT_PHOTO_BACKGROUND);
    setSegBusy(false);
    setCompBusy(false);
    setBgError(null);
  }, []);

  const resetFraming = useCallback(() => {
    setZoom(1);
    setRotation(0);
    setCrop({ x: 0, y: 0 });
    setCropPixels(null);
    setResetKey((key) => key + 1);
  }, []);

  const resetEdits = useCallback(() => {
    resetFraming();
    setBrightness(100);
    setContrast(100);
    setDownloadNote(null);
    setExportError(null);
    resetBackground();
  }, [resetBackground, resetFraming]);

  const runFaceAnalysis = useCallback((image: HTMLImageElement) => {
    const runId = ++faceRunId.current;
    setFace(null);
    setFaceStatus("loading");
    detectFaceLandmarks(image)
      .then((landmarks) => {
        if (faceRunId.current !== runId) return;
        if (!landmarks) {
          setFace(null);
          setFaceStatus("none");
          return;
        }
        const geometry = faceGeometryFromLandmarks(
          landmarks,
          image.naturalWidth,
          image.naturalHeight
        );
        if (!geometry) {
          setFace(null);
          setFaceStatus("none");
          return;
        }
        setFace(geometry);
        setFaceStatus("ready");
      })
      .catch(() => {
        if (faceRunId.current !== runId) return;
        setFace(null);
        setFaceStatus("error");
      });
  }, []);

  const startCompositing = useCallback(
    (image: HTMLImageElement, mode: string, personMask: PersonMask) => {
      const runId = ++compRunId.current;
      if (compTimerRef.current !== null) {
        window.clearTimeout(compTimerRef.current);
        compTimerRef.current = null;
      }
      setCompBusy(true);
      setBgError(null);
      compTimerRef.current = window.setTimeout(() => {
        compTimerRef.current = null;
        void (async () => {
          let createdUrl: string | null = null;
          try {
            if (compRunId.current !== runId) return;
            const result = renderCompositedSource({
              image,
              sourceWidth: image.naturalWidth,
              sourceHeight: image.naturalHeight,
              background: mode,
              mask: personMask,
              maxEdge: 2400,
            });
            const blob = await canvasToBlob(result.canvas, "image/png");
            if (compRunId.current !== runId) return;
            createdUrl = URL.createObjectURL(blob);
            const processedImage = await loadImageFromUrl(createdUrl);
            if (compRunId.current !== runId) {
              URL.revokeObjectURL(createdUrl);
              return;
            }
            const next: ProcessedBackground = {
              url: createdUrl,
              image: processedImage,
              width: result.width,
              height: result.height,
            };
            createdUrl = null;
            const previous = processedRef.current;
            processedRef.current = next;
            processedColorRef.current = mode;
            setProcessed(next);
            setCompBusy(false);
            if (previous && previous.url !== next.url) {
              window.setTimeout(() => URL.revokeObjectURL(previous.url), 1500);
            }
          } catch (err) {
            if (createdUrl) URL.revokeObjectURL(createdUrl);
            if (compRunId.current !== runId) return;
            processedColorRef.current = null;
            setCompBusy(false);
            setBgError(
              err instanceof Error
                ? err.message
                : "Could not replace the background."
            );
            backgroundModeRef.current = "original";
            setBackgroundMode("original");
          }
        })();
      }, 60);
    },
    []
  );

  const startSegmentation = useCallback(
    (image: HTMLImageElement) => {
      if (segBusyRef.current) return;
      const runId = ++segRunId.current;
      segBusyRef.current = true;
      setSegBusy(true);
      setBgError(null);
      segmentPersonMask(image)
        .then((result) => {
          if (segRunId.current !== runId) return;
          segBusyRef.current = false;
          setSegBusy(false);
          maskRef.current = result;
          const mode = backgroundModeRef.current;
          if (mode !== "original") {
            startCompositing(image, mode, result);
          }
        })
        .catch((err) => {
          if (segRunId.current !== runId) return;
          segBusyRef.current = false;
          setSegBusy(false);
          setBgError(
            err instanceof Error
              ? err.message
              : "Background replacement could not run in this browser."
          );
          backgroundModeRef.current = "original";
          setBackgroundMode("original");
        });
    },
    [startCompositing]
  );

  const cancelCompositing = useCallback(() => {
    compRunId.current += 1;
    if (compTimerRef.current !== null) {
      window.clearTimeout(compTimerRef.current);
      compTimerRef.current = null;
    }
    setCompBusy(false);
  }, []);

  const acceptFile = useCallback(
    async (files: File[]) => {
      const nextFile = files[0];
      if (!nextFile) return;
      setError(null);
      setDownloadNote(null);
      setExportError(null);
      const requestId = ++loadRunId.current;
      try {
        if (nextFile.size > MAX_INPUT_BYTES) {
          throw new Error(
            "This image is over 50 MB. Choose a smaller photo to crop."
          );
        }
        const loaded = await loadImageFile(nextFile);
        if (loadRunId.current !== requestId) {
          URL.revokeObjectURL(loaded.url);
          return;
        }
        resetEdits();
        setSource(loaded);
        setFile(nextFile);
        if (activePreset.smartChecks) {
          runFaceAnalysis(loaded.image);
        } else {
          faceRunId.current += 1;
          setFace(null);
          setFaceStatus("idle");
        }
      } catch (err) {
        if (loadRunId.current !== requestId) return;
        setError(
          err instanceof Error ? err.message : "Could not load this photo."
        );
      }
    },
    [activePreset.smartChecks, resetEdits, runFaceAnalysis]
  );

  usePendingInput(slug, (files) => {
    void acceptFile(files);
  });

  const active: LoadedImage | null = source
    ? activePreset.smartChecks &&
      backgroundMode !== "original" &&
      processed
      ? processed
      : source
    : null;
  const activeUrl = active?.url ?? null;
  const fillBackground =
    backgroundMode === "original" ? DEFAULT_PHOTO_BACKGROUND : backgroundMode;

  useEffect(() => {
    activeUrlRef.current = activeUrl;
  }, [activeUrl]);

  /* ---- Live contained preview for signature-style presets ---- */
  useEffect(() => {
    if (!isContain || !active || !containCanvasRef.current) return;
    const previewScale = 4;
    const rendered = renderContainedPhoto({
      image: active.image,
      sourceWidth: active.width,
      sourceHeight: active.height,
      rotationDeg: rotation,
      outputWidth: output.width * previewScale,
      outputHeight: output.height * previewScale,
      background: fillBackground,
      brightness,
      contrast,
      scale: zoom,
    });
    const canvas = containCanvasRef.current;
    canvas.width = rendered.width;
    canvas.height = rendered.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(rendered, 0, 0);
  }, [
    isContain,
    active,
    output.width,
    output.height,
    rotation,
    zoom,
    fillBackground,
    brightness,
    contrast,
  ]);

  const validCrop = useMemo<CropBox | null>(() => {
    if (!cropPixels || !activeUrl || cropPixels.url !== activeUrl) return null;
    return cropPixels.box;
  }, [cropPixels, activeUrl]);

  const checks = useMemo<FramingCheck[]>(() => {
    if (!source || !active) return [];
    const box = isContain
      ? { x: 0, y: 0, width: active.width, height: active.height }
      : validCrop;
    if (!box) return [];
    return evaluateFramingChecks({
      preset: activePreset,
      outputWidth: output.width,
      outputHeight: output.height,
      sourceWidth: active.width,
      sourceHeight: active.height,
      crop: box,
      rotationDeg: rotation,
      face,
      faceStatus,
    });
  }, [
    source,
    active,
    isContain,
    validCrop,
    activePreset,
    output.width,
    output.height,
    rotation,
    face,
    faceStatus,
  ]);

  const guide = useMemo(() => {
    if (isContain || !activePreset.smartChecks) return null;
    const eyeMid =
      (activePreset.eyeLineRatio.min + activePreset.eyeLineRatio.max) / 2;
    const headMid =
      (activePreset.headSizeRatio.min + activePreset.headSizeRatio.max) / 2;
    const headTop = eyeMid - headMid * EYE_LINE_FROM_HEAD_TOP;
    const headWidth = clamp(
      0.72 * headMid * (output.height / output.width),
      0.3,
      0.92
    );
    return {
      eyeLinePct: eyeMid * 100,
      headTopPct: clamp(headTop, 0, 1) * 100,
      headHeightPct: headMid * 100,
      headWidthPct: headWidth * 100,
    };
  }, [activePreset, isContain, output.height, output.width]);

  const sheetCapacity = useMemo(
    () =>
      computePrintSheetLayout({
        paper: sheetPaper,
        photoWidthPx: output.width,
        photoHeightPx: output.height,
        dpi: PHOTO_DPI,
        count: 1,
      }).capacity,
    [sheetPaper, output.width, output.height]
  );
  const effectiveSheetCount =
    sheetCapacity > 0 ? clamp(sheetCount, 1, sheetCapacity) : 0;
  const sheetLayout = useMemo(
    () =>
      computePrintSheetLayout({
        paper: sheetPaper,
        photoWidthPx: output.width,
        photoHeightPx: output.height,
        dpi: PHOTO_DPI,
        count: effectiveSheetCount,
      }),
    [sheetPaper, output.width, output.height, effectiveSheetCount]
  );

  const bgBusy = segBusy || compBusy;
  const canDownload = Boolean(
    source &&
      active &&
      (isContain || validCrop) &&
      !bgBusy &&
      !exporting
  );
  const backgroundIsCustom =
    backgroundMode !== "original" &&
    !PHOTO_BACKGROUND_SWATCHES.some(
      (swatch) => swatch.hex.toLowerCase() === backgroundMode.toLowerCase()
    );

  const selectPreset = (nextId: PhotoSizePresetId) => {
    if (lockedPreset) return;
    const nextPreset = getPhotoSizePreset(nextId);
    setPresetId(nextId);
    resetFraming();
    setDownloadNote(null);
    setExportError(null);
    if (!source || !nextPreset.smartChecks) return;
    if (faceStatus === "idle") runFaceAnalysis(source.image);
    const mode = backgroundModeRef.current;
    if (mode === "original") return;
    if (maskRef.current) {
      if (processedColorRef.current !== mode || !processedRef.current) {
        startCompositing(source.image, mode, maskRef.current);
      }
    } else {
      startSegmentation(source.image);
    }
  };

  const chooseBackground = (hex: string) => {
    setBgError(null);
    setDownloadNote(null);
    setExportError(null);
    backgroundModeRef.current = hex;
    setBackgroundMode(hex);
    if (!source || !activePreset.smartChecks) return;
    if (hex === "original") {
      cancelCompositing();
      return;
    }
    if (maskRef.current) {
      if (processedColorRef.current === hex && processedRef.current) {
        cancelCompositing();
      } else {
        startCompositing(source.image, hex, maskRef.current);
      }
      return;
    }
    startSegmentation(source.image);
  };

  const handleCropData = useCallback((_area: Area, pixels: Area) => {
    const url = activeUrlRef.current;
    if (!url) return;
    setCropPixels((prev) => {
      if (
        prev &&
        prev.url === url &&
        Math.abs(prev.box.x - pixels.x) < 0.01 &&
        Math.abs(prev.box.y - pixels.y) < 0.01 &&
        Math.abs(prev.box.width - pixels.width) < 0.01 &&
        Math.abs(prev.box.height - pixels.height) < 0.01
      ) {
        return prev;
      }
      return {
        url,
        box: {
          x: pixels.x,
          y: pixels.y,
          width: pixels.width,
          height: pixels.height,
        },
      };
    });
  }, []);

  const handleCropSizeChange = useCallback((size: Size) => {
    setCropSize(size);
  }, []);

  const handleMediaLoaded = useCallback((size: MediaSize) => {
    mediaSizeRef.current = size;
  }, []);

  const handleZoomChange = useCallback((next: number) => {
    setZoom(clamp(next, PHOTO_MIN_ZOOM, PHOTO_MAX_ZOOM));
  }, []);

  const handleRotationChange = useCallback((next: number) => {
    setRotation(
      clamp(normalizeRotation(next), -ROTATION_LIMIT, ROTATION_LIMIT)
    );
  }, []);

  const handleAutoAlign = () => {
    if (!active || !face || faceStatus !== "ready") return;
    const media = mediaSizeRef.current;
    const container = cropContainerRef.current?.getBoundingClientRect();
    if (!media || !container || container.width <= 0 || container.height <= 0) {
      setExportError("Wait for the crop preview to finish loading, then try again.");
      return;
    }
    const plan = computeAutoAlign({
      preset: activePreset,
      sourceWidth: active.width,
      sourceHeight: active.height,
      face,
    });
    if (Math.abs(plan.rotationDeg) > ROTATION_LIMIT) {
      setExportError(
        "The detected tilt is too large to level automatically. Rotate the photo manually."
      );
      return;
    }
    const nextCropArea = cropAreaSize(
      media.width,
      media.height,
      container.width,
      container.height,
      aspect,
      plan.rotationDeg
    );
    const initial = getInitialCropFromCroppedAreaPixels(
      plan.croppedAreaPixels,
      media,
      plan.rotationDeg,
      nextCropArea,
      PHOTO_MIN_ZOOM,
      PHOTO_MAX_ZOOM
    );
    setExportError(null);
    setDownloadNote(null);
    setRotation(plan.rotationDeg);
    setZoom(initial.zoom);
    setCrop(initial.crop);
    setCropPixels(null);
  };

  const handleDownload = async () => {
    if (!source || !active || !file || exporting) return;
    setExportError(null);
    setDownloadNote(null);
    if (!isContain && !validCrop) {
      setExportError("Wait for the crop preview to finish loading.");
      return;
    }
    if (bgBusy) {
      setExportError("Wait for the background update to finish.");
      return;
    }
    setExporting(true);
    try {
      const photoCanvas = isContain
        ? renderContainedPhoto({
            image: active.image,
            sourceWidth: active.width,
            sourceHeight: active.height,
            rotationDeg: rotation,
            outputWidth: output.width,
            outputHeight: output.height,
            background: fillBackground,
            brightness,
            contrast,
            scale: zoom,
          })
        : renderCroppedPhoto({
            image: active.image,
            sourceWidth: active.width,
            sourceHeight: active.height,
            crop:
              validCrop ??
              defaultCoverCrop(active.width, active.height, aspect),
            rotationDeg: rotation,
            outputWidth: output.width,
            outputHeight: output.height,
            background: fillBackground,
            brightness,
            contrast,
          });
      const base = safeBaseName(file.name || "photo");

      if (exportMode === "sheet") {
        const layout = computePrintSheetLayout({
          paper: sheetPaper,
          photoWidthPx: output.width,
          photoHeightPx: output.height,
          dpi: PHOTO_DPI,
          count: effectiveSheetCount,
        });
        if (layout.count <= 0) {
          throw new Error("This photo is too large to fit on that sheet.");
        }
        const sheet = renderPrintSheet(photoCanvas, layout);
        const blob = await encodeSheet(sheet, "image/jpeg");
        downloadBlob(
          blob,
          `${base}-${activePreset.id}-${sheetPaper}-sheet.jpg`
        );
        setDownloadNote(
          `${layout.count} photos · ${
            sheetPaper === "a4" ? "A4" : "4×6 in"
          } sheet · ${formatBytes(blob.size)}`
        );
      } else {
        const mime = format === "png" ? "image/png" : "image/jpeg";
        const encoded = await encodePhotoUnderLimit(
          photoCanvas,
          mime,
          maxKb
        );
        if (maxKb && !encoded.targetMet) {
          throw new Error(
            `Could not keep this ${format.toUpperCase()} under ${maxKb} KB at ${output.width}×${output.height} px. Try JPG.`
          );
        }
        const ext = format === "png" ? "png" : "jpg";
        downloadBlob(
          encoded.blob,
          `${base}-${activePreset.id}-${output.width}x${output.height}.${ext}`
        );
        setDownloadNote(
          `${output.width}×${output.height} px ${format.toUpperCase()} · ${formatBytes(
            encoded.blob.size
          )}${maxKb ? ` · under ${maxKb} KB` : ""}`
        );
      }
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Could not export this photo."
      );
    } finally {
      setExporting(false);
    }
  };

  /* ------------------------------ Empty state ---------------------------- */
  if (!source) {
    return (
      <div className="space-y-4">
        {error && <ErrorAlert message={error} />}
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] p-4 sm:p-5">
            <ImageDropzone
              onFiles={(files) => void acceptFile(files)}
              title={
                lockedPreset
                  ? `Drop a photo for ${activePreset.chipLabel}`
                  : "Drop a portrait photo to crop"
              }
              hint="JPG · PNG · WebP · plain background works best · stays on your device"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                <ScanFace className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                Smart face guides
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                AI background cutout
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                <FileImage className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                KB-limited export
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]">
                <Printer className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                4×6 &amp; A4 print sheets
              </span>
            </div>
          </div>
          <aside className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
            {lockedPreset ? (
              <div className="space-y-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Fixed preset for this page
                </p>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {activePreset.label}
                </h2>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Exports {output.width}×{output.height} px
                  {maxKb ? ` and compresses under ${maxKb} KB` : ""}.
                </p>
                <a
                  href={activePreset.officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] underline-offset-2 hover:underline"
                >
                  Official requirements · {activePreset.officialSourceName}
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <>
                <h2 className={SECTION_TITLE}>Standard sizes built in</h2>
                <ul className="mt-3 space-y-2">
                  {PHOTO_SIZE_PRESETS.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2 text-xs last:border-0 last:pb-0"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {item.chipLabel}
                      </span>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {item.maxKb
                          ? `≤ ${item.maxKb} KB`
                          : item.unit === "px"
                            ? "exact px"
                            : `${PHOTO_DPI} DPI`}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-4 flex items-start gap-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Photos never leave this device. Face alignment and background
                cutout load only when needed and run in your browser.
              </span>
            </p>
          </aside>
        </div>
      </div>
    );
  }

  if (!active) return null;

  /* -------------------------------- Editor ------------------------------- */
  const dimensionSummary =
    activePreset.unit === "px"
      ? `${activePreset.width}×${activePreset.height} px`
      : `${activePreset.width}×${activePreset.height} ${activePreset.unit} → ${output.width}×${output.height} px at ${PHOTO_DPI} DPI`;

  return (
    <div className={`space-y-4 ${source ? "pb-24 lg:pb-0" : ""}`}>
      {error && <ErrorAlert message={error} />}
      <input
        ref={fileInputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="hidden"
        aria-hidden="true"
        onChange={(event) => {
          const files = event.target.files ? Array.from(event.target.files) : [];
          event.target.value = "";
          if (files.length > 0) void acceptFile(files);
        }}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(320px,2fr)]">
        {/* ----------------------------- Left: canvas ---------------------- */}
        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {activePreset.label}
                </h2>
                {lockedPreset && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                    <Lock className="h-3 w-3" aria-hidden="true" />
                    Fixed preset
                  </span>
                )}
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {dimensionSummary}
                {maxKb ? ` · max ${maxKb} KB` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={secondaryButton}
              disabled={exporting}
            >
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Change photo
            </button>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
            {isContain ? (
              <div className="flex min-h-[220px] items-center justify-center p-4 sm:min-h-[280px]">
                <canvas
                  ref={containCanvasRef}
                  aria-label="Signature crop preview"
                  className="max-h-[320px] w-auto max-w-full rounded-md shadow-sm"
                />
              </div>
            ) : (
              <div
                ref={cropContainerRef}
                className="relative h-[380px] w-full sm:h-[460px] lg:h-[540px]"
              >
                <Cropper
                  key={`${activePreset.id}:${source.url}:${resetKey}`}
                  image={active.url}
                  crop={crop}
                  zoom={zoom}
                  rotation={rotation}
                  aspect={aspect}
                  minZoom={PHOTO_MIN_ZOOM}
                  maxZoom={PHOTO_MAX_ZOOM}
                  zoomSpeed={1}
                  zoomWithScroll
                  showGrid={false}
                  cropShape="rect"
                  restrictPosition
                  onCropChange={setCrop}
                  onZoomChange={handleZoomChange}
                  onRotationChange={handleRotationChange}
                  onCropComplete={handleCropData}
                  onCropAreaChange={handleCropData}
                  onCropSizeChange={handleCropSizeChange}
                  onMediaLoaded={handleMediaLoaded}
                  mediaProps={{ alt: "Portrait crop preview", draggable: false }}
                  cropperProps={{
                    "aria-label":
                      "Crop area. Drag to reposition, scroll or pinch to zoom.",
                  }}
                  style={{
                    containerStyle: { backgroundColor: "var(--bg-canvas)" },
                    mediaStyle: {
                      filter:
                        brightness === 100 && contrast === 100
                          ? "none"
                          : `brightness(${brightness}%) contrast(${contrast}%)`,
                    },
                    cropAreaStyle: {
                      borderColor: "var(--accent-primary)",
                      borderWidth: 2,
                      color: "var(--bg-overlay)",
                    },
                  }}
                />

                {cropSize && guide && (
                  <div
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
                    style={{
                      width: cropSize.width,
                      height: cropSize.height,
                    }}
                    aria-hidden="true"
                  >
                    <div className="absolute left-1/2 top-0 h-full -translate-x-1/2 border-l border-dashed border-[var(--accent-primary)] opacity-50" />
                    <div
                      className="absolute left-0 right-0 border-t border-dashed border-[var(--accent-primary)] opacity-90"
                      style={{ top: `${guide.eyeLinePct}%` }}
                    />
                    <span
                      className="absolute left-1.5 -translate-y-1/2 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]"
                      style={{ top: `${guide.eyeLinePct}%` }}
                    >
                      Eye line
                    </span>
                    <div
                      className="absolute left-1/2 -translate-x-1/2 rounded-[50%] border-2 border-dashed border-[var(--accent-primary)] opacity-75"
                      style={{
                        top: `${guide.headTopPct}%`,
                        height: `${guide.headHeightPct}%`,
                        width: `${guide.headWidthPct}%`,
                      }}
                    />
                  </div>
                )}

                {bgBusy && (
                  <div
                    role="status"
                    className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-secondary)]"
                  >
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>
                      {segBusy
                        ? "Removing background locally…"
                        : "Blending new background…"}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-[var(--text-muted)]">
            {isContain
              ? "The whole image stays inside the frame · Adjust zoom and rotation below"
              : "Drag to reposition · Scroll or pinch to zoom · Use keyboard arrows to nudge"}
          </p>

          <section aria-label="Live framing checks">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className={SECTION_TITLE}>Live checks</h3>
              {!isContain && <FaceStatusBadge status={faceStatus} />}
            </div>
            {checks.length > 0 ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {checks.map((check) => (
                  <CheckItem key={check.id} check={check} />
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs text-[var(--text-muted)]">
                Preparing crop preview…
              </p>
            )}
          </section>
        </div>

        {/* ----------------------------- Right: controls ------------------- */}
        <aside className="flex flex-col gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
          <section aria-labelledby="passport-size-heading">
            <h2 id="passport-size-heading" className={SECTION_TITLE}>
              Photo size
            </h2>
            {lockedPreset ? (
              <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5">
                <Lock
                  className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-[var(--text-primary)]">
                  {activePreset.chipLabel}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">
                  fixed for this page
                </span>
              </div>
            ) : (
              <div
                role="group"
                aria-label="Photo size preset"
                className="mt-2 flex flex-wrap gap-1.5"
              >
                {PHOTO_SIZE_PRESETS.map((item) => {
                  const activeChip = item.id === activePreset.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={activeChip}
                      onClick={() => selectPreset(item.id)}
                      disabled={exporting}
                      className={`rounded-xl border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        activeChip
                          ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {item.chipLabel}
                    </button>
                  );
                })}
              </div>
            )}
            {activePreset.smartChecks && (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Target: head{" "}
                {Math.round(activePreset.headSizeRatio.min * 100)}–
                {Math.round(activePreset.headSizeRatio.max * 100)}% of photo
                height · eyes{" "}
                {Math.round(activePreset.eyeLineRatio.min * 100)}–
                {Math.round(activePreset.eyeLineRatio.max * 100)}% from the top.
              </p>
            )}
          </section>

          <div className="h-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <section aria-labelledby="passport-background-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="passport-background-heading" className={SECTION_TITLE}>
                Background
              </h2>
              {activePreset.smartChecks && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-primary)]">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  AI cutout
                </span>
              )}
            </div>
            <div
              role="group"
              aria-label="Photo background"
              className="mt-3 flex flex-wrap items-center gap-2"
            >
              <button
                type="button"
                aria-pressed={backgroundMode === "original"}
                onClick={() => chooseBackground("original")}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  backgroundMode === "original"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                Original
              </button>
              {PHOTO_BACKGROUND_SWATCHES.map((swatch) => {
                const selected =
                  backgroundMode.toLowerCase() === swatch.hex.toLowerCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.name}
                    aria-label={`${swatch.name} background`}
                    aria-pressed={selected}
                    onClick={() => chooseBackground(swatch.hex)}
                    className={`h-8 w-8 rounded-full border-2 border-[var(--border-strong)] transition-shadow ${
                      selected
                        ? "ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-canvas)]"
                        : ""
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                );
              })}
              <label
                title="Custom background colour"
                className={`relative inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-card)] focus-within:ring-2 focus-within:ring-[var(--accent-primary)] focus-within:ring-offset-2 focus-within:ring-offset-[var(--bg-canvas)] ${
                  backgroundIsCustom
                    ? "ring-2 ring-[var(--accent-primary)] ring-offset-2 ring-offset-[var(--bg-canvas)]"
                    : ""
                }`}
              >
                <input
                  type="color"
                  value={customColor}
                  aria-label="Custom background colour"
                  onChange={(event) => {
                    const value = event.target.value;
                    setCustomColor(value);
                    chooseBackground(value);
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                {backgroundIsCustom ? (
                  <span
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{ backgroundColor: customColor }}
                  />
                ) : (
                  <span
                    className="pointer-events-none text-[11px] font-semibold text-[var(--text-secondary)]"
                    aria-hidden="true"
                  >
                    +
                  </span>
                )}
              </label>
            </div>
            {bgError && (
              <p role="alert" className="mt-2 text-xs text-[var(--danger)]">
                {bgError}
              </p>
            )}
            {activePreset.smartChecks ? (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Pick a swatch to replace the background with on-device AI.
                Nothing leaves your browser.
              </p>
            ) : (
              <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Used as the canvas colour; the whole signature stays visible
                inside the frame.
              </p>
            )}
            {bgBusy && (
              <p
                role="status"
                className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]"
              >
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                {segBusy
                  ? "Removing background locally…"
                  : "Blending new background…"}
              </p>
            )}
          </section>

          <div className="h-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <section aria-labelledby="passport-adjust-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="passport-adjust-heading" className={SECTION_TITLE}>
                Adjust
              </h2>
              <button
                type="button"
                onClick={resetEdits}
                disabled={exporting}
                className={secondaryButton}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Reset
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <SliderField
                id="passport-zoom"
                label="Zoom"
                display={`${zoom.toFixed(2)}×`}
                min={PHOTO_MIN_ZOOM}
                max={isContain ? CONTAIN_MAX_ZOOM : PHOTO_MAX_ZOOM}
                step={0.01}
                value={zoom}
                onChange={(value) => setZoom(value)}
              />
              <SliderField
                id="passport-rotate"
                label="Rotate"
                display={`${rotation.toFixed(1)}°`}
                min={-ROTATION_LIMIT}
                max={ROTATION_LIMIT}
                step={0.5}
                value={rotation}
                onChange={handleRotationChange}
              />
              <div className="grid grid-cols-2 gap-3">
                <SliderField
                  id="passport-brightness"
                  label="Brightness"
                  display={`${brightness}%`}
                  min={60}
                  max={140}
                  step={1}
                  value={brightness}
                  onChange={setBrightness}
                />
                <SliderField
                  id="passport-contrast"
                  label="Contrast"
                  display={`${contrast}%`}
                  min={60}
                  max={140}
                  step={1}
                  value={contrast}
                  onChange={setContrast}
                />
              </div>
            </div>
          </section>

          {activePreset.smartChecks && (
            <>
              <div
                className="h-px bg-[var(--border-subtle)]"
                aria-hidden="true"
              />
              <section aria-labelledby="passport-smart-heading">
                <div className="flex items-center justify-between gap-2">
                  <h2 id="passport-smart-heading" className={SECTION_TITLE}>
                    Smart align
                  </h2>
                  <FaceStatusBadge status={faceStatus} />
                </div>
                <button
                  type="button"
                  onClick={handleAutoAlign}
                  disabled={faceStatus !== "ready" || bgBusy || exporting}
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[var(--bg-card)] disabled:text-[var(--text-muted)]"
                >
                  {faceStatus === "loading" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <WandSparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {faceStatus === "loading"
                    ? "Finding face…"
                    : faceStatus === "ready"
                      ? "Auto-align face"
                      : faceStatus === "none"
                        ? "No face found — crop manually"
                        : faceStatus === "error"
                          ? "Face model unavailable"
                          : "Auto-align face"}
                </button>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  Levels the eyes, centres the face and fits the head to the
                  target range using MediaPipe landmarks loaded on demand.
                </p>
              </section>
            </>
          )}

          <div className="h-px bg-[var(--border-subtle)]" aria-hidden="true" />

          <section aria-labelledby="passport-export-heading">
            <h2 id="passport-export-heading" className={SECTION_TITLE}>
              Export
            </h2>
            <div
              role="group"
              aria-label="Export type"
              className="mt-2 grid grid-cols-2 gap-2"
            >
              <button
                type="button"
                aria-pressed={exportMode === "single"}
                onClick={() => setExportMode("single")}
                disabled={exporting}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors disabled:opacity-50 ${
                  exportMode === "single"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
                Single photo
              </button>
              <button
                type="button"
                aria-pressed={exportMode === "sheet"}
                onClick={() => setExportMode("sheet")}
                disabled={exporting}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors disabled:opacity-50 ${
                  exportMode === "sheet"
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print sheet
              </button>
            </div>

            {exportMode === "single" ? (
              <>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className={labelClass}>File format</span>
                  <div
                    role="group"
                    aria-label="File format"
                    className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5"
                  >
                    {(["jpg", "png"] as const).map((value) => (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={format === value}
                        onClick={() => setFormat(value)}
                        disabled={exporting}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                          format === value
                            ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {value.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {output.width}×{output.height} px
                  {maxKb
                    ? ` · automatically compressed under ${maxKb} KB`
                    : activePreset.unit === "px"
                      ? " · exact pixels"
                      : ` · print-ready at ${PHOTO_DPI} DPI`}
                </p>
              </>
            ) : (
              <>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <span className={labelClass}>Paper</span>
                  <div
                    role="group"
                    aria-label="Sheet paper"
                    className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5"
                  >
                    {(
                      [
                        { id: "4x6", label: "4×6 in" },
                        { id: "a4", label: "A4" },
                      ] as const
                    ).map((paper) => (
                      <button
                        key={paper.id}
                        type="button"
                        aria-pressed={sheetPaper === paper.id}
                        onClick={() => setSheetPaper(paper.id)}
                        disabled={exporting}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-50 ${
                          sheetPaper === paper.id
                            ? "bg-[var(--accent-primary)] text-[var(--accent-contrast)]"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {paper.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <label htmlFor="passport-sheet-count" className={labelClass}>
                    Copies
                  </label>
                  <div className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5 focus-within:ring-2 focus-within:ring-[var(--accent-primary)]">
                    <button
                      type="button"
                      aria-label="One fewer copy"
                      onClick={() => {
                        setSheetCountDraft(null);
                        setSheetCount(Math.max(1, effectiveSheetCount - 1));
                      }}
                      disabled={
                        exporting ||
                        sheetCapacity === 0 ||
                        effectiveSheetCount <= 1
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      −
                    </button>
                    <input
                      id="passport-sheet-count"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={Math.max(1, sheetCapacity)}
                      value={
                        sheetCountDraft ?? String(effectiveSheetCount)
                      }
                      onChange={(event) => {
                        const raw = event.target.value;
                        if (raw === "") {
                          setSheetCountDraft("");
                          return;
                        }
                        setSheetCountDraft(null);
                        const parsed = Number(raw);
                        if (Number.isFinite(parsed)) {
                          setSheetCount(
                            clamp(
                              Math.round(parsed),
                              1,
                              Math.max(1, sheetCapacity)
                            )
                          );
                        }
                      }}
                      onBlur={() => setSheetCountDraft(null)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.currentTarget.blur();
                        }
                      }}
                      disabled={exporting || sheetCapacity === 0}
                      className="h-7 w-11 border-x border-[var(--border-subtle)] bg-transparent text-center font-mono text-xs text-[var(--text-primary)] outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    />
                    <button
                      type="button"
                      aria-label="One more copy"
                      onClick={() => {
                        setSheetCountDraft(null);
                        setSheetCount(
                          Math.min(
                            Math.max(1, sheetCapacity),
                            effectiveSheetCount + 1
                          )
                        );
                      }}
                      disabled={
                        exporting ||
                        sheetCapacity === 0 ||
                        effectiveSheetCount >= sheetCapacity
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-sm font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {sheetLayout.count > 0
                    ? `${sheetLayout.count} photo${
                        sheetLayout.count === 1 ? "" : "s"
                      } · ${sheetLayout.columns}×${sheetLayout.rows} grid · JPG with dashed cut guides`
                    : "This photo is too large to fit on the selected sheet."}
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                  {sheetCapacity > 0
                    ? `Up to ${sheetCapacity} photos of this size fit on ${
                        sheetPaper === "a4" ? "A4" : "4×6 in"
                      }.${
                        sheetCount > sheetCapacity
                          ? ` Showing ${effectiveSheetCount} to fit the sheet.`
                          : ""
                      }`
                    : "Choose a smaller preset or switch to A4."}
                </p>
                {maxKb && (
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
                    The {maxKb} KB cap applies to single-photo downloads; print
                    sheets are not size-limited.
                  </p>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => void handleDownload()}
              disabled={!canDownload}
              className={`mt-3 w-full justify-center ${primaryButton}`}
            >
              {exporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : exportMode === "sheet" ? (
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {exporting
                ? "Exporting…"
                : exportMode === "sheet"
                  ? `Download sheet (${sheetLayout.count})`
                  : `Download ${output.width}×${output.height} ${format.toUpperCase()}`}
            </button>

            {downloadNote && (
              <p
                role="status"
                className="mt-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--success-soft)] px-3 py-2 text-xs text-[var(--text-primary)]"
              >
                {downloadNote}
              </p>
            )}
            {exportError && (
              <div className="mt-2">
                <ErrorAlert message={exportError} />
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <a
                href={activePreset.officialSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] underline-offset-2 hover:underline"
              >
                Official requirements · {activePreset.officialSourceName}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
            <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              <Lock className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                Processed entirely in your browser. No uploads, no account.
              </span>
            </p>
          </section>
        </aside>
      </div>

      {/* Mobile sticky Download */}
      <div className="sticky bottom-3 z-20 flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-2.5 shadow-sm lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
            {exportMode === "sheet"
              ? `${sheetLayout.count} photos · ${sheetPaper === "a4" ? "A4" : "4×6 in"} sheet`
              : `${output.width}×${output.height} px ${format.toUpperCase()}`}
          </p>
          <p className="truncate font-mono text-[10px] text-[var(--text-muted)]">
            {exportMode === "sheet"
              ? "JPG with cut lines"
              : maxKb
                ? `Compressed under ${maxKb} KB`
                : activePreset.chipLabel}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={!canDownload}
          className={primaryButton}
        >
          {exporting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {exporting ? "Exporting…" : "Download"}
        </button>
      </div>
    </div>
  );
}
