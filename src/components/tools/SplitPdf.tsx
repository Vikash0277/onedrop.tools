"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from "react";
import {
  AlertTriangle,
  Check,
  Download,
  FileArchive,
  Files,
  FileText,
  FolderArchive,
  Layers,
  ListChecks,
  Loader2,
  RefreshCw,
  Scissors,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { zipSync } from "fflate";
import { usePendingInput } from "@/hooks/usePendingInput";
import {
  ErrorBox,
  PdfDropzone,
  downloadBytes,
  formatFileSize,
} from "@/components/tools/pdf/PdfShared";
import { openPdfPreview, renderPdfThumbnail, type PdfPreviewDocument } from "@/lib/pdfPreview";
import {
  buildSplitPlan,
  describePdfError,
  parseSplitRanges,
  sanitizePdfBaseName,
  serializeRanges,
  splitBaseName,
  toggleRangeCut,
  uniquePdfFileNames,
  type SplitMode,
  type SplitPlanResult,
  type SplitResults,
  type SplitWorkerMessage,
  type SplitWorkerRequest,
} from "@/lib/splitPdf";

interface LoadedPdf {
  file: File;
  bytes: Uint8Array;
  preview: PdfPreviewDocument;
  pageCount: number;
}

const LARGE_FILE_BYTES = 50 * 1024 * 1024;

const sectionTitle =
  "text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]";
const primaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-medium text-[var(--accent-contrast)] transition-colors hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] disabled:cursor-not-allowed disabled:opacity-50";
const iconButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-40";
const fieldClass =
  "w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-base text-[var(--text-primary)] focus:border-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-60";

const MODES: Array<{
  id: SplitMode;
  label: string;
  description: string;
  icon: typeof Scissors;
}> = [
  {
    id: "custom",
    label: "Custom ranges",
    description: "Each range becomes one separate PDF.",
    icon: Scissors,
  },
  {
    id: "every-n",
    label: "Every N pages",
    description: "Split the document into fixed-size page chunks.",
    icon: Layers,
  },
  {
    id: "every-page",
    label: "Every page",
    description: "Create one PDF for every page in the document.",
    icon: Files,
  },
  {
    id: "extract",
    label: "Extract selected",
    description: "Combine the pages you select into one PDF.",
    icon: ListChecks,
  },
];

function PageTile({
  pdf,
  pageNumber,
  groupIndex,
  selected,
  selectable,
  cutState,
  onPageClick,
  onToggleCut,
  busy,
}: {
  pdf: PdfPreviewDocument["pdf"];
  pageNumber: number;
  groupIndex: number | null;
  selected: boolean;
  selectable: boolean;
  cutState: "active" | "inactive" | "disabled" | null;
  onPageClick: (event: ReactMouseEvent<HTMLButtonElement>) => void;
  onToggleCut: () => void;
  busy: boolean;
}) {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    if (inView) return;
    const node = frameRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "420px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);

  useEffect(() => {
    if (!inView) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    renderPdfThumbnail(pdf, pageNumber, 360)
      .then(({ blob }) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setThumbUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setPreviewFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [inView, pdf, pageNumber]);

  const toneClass = groupIndex !== null ? `split-tone-${groupIndex % 8}` : "";
  const pageLabel = `Page ${pageNumber}${
    groupIndex !== null ? `, output file ${groupIndex + 1}` : ", not assigned to a file"
  }`;
  const cardContent = (
    <>
      <span className="split-page-band" aria-hidden="true" />
      <span ref={frameRef} className="split-page-frame">
        {thumbUrl ? (
          // Blob URL generated locally from the user's PDF page.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={thumbUrl}
            alt=""
            draggable={false}
            className="split-page-image"
          />
        ) : previewFailed && inView ? (
          <span className="flex flex-col items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <FileText className="h-5 w-5" aria-hidden="true" />
            <span>No preview</span>
          </span>
        ) : (
          <span className="flex items-center justify-center text-[var(--text-muted)]" aria-hidden="true">
            {inView ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <span className="font-mono text-xs">{pageNumber}</span>
            )}
          </span>
        )}
        {selected && (
          <span className="split-page-check" aria-hidden="true">
            <Check className="h-3.5 w-3.5" />
          </span>
        )}
      </span>
      <span className="flex items-center justify-between gap-2 px-2 py-1.5">
        <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
          {pageNumber}
        </span>
        <span className="flex min-w-0 items-center gap-1 text-[10px] text-[var(--text-muted)]">
          <span className="split-file-dot" aria-hidden="true" />
          <span className="truncate">
            {groupIndex !== null ? `File ${groupIndex + 1}` : "No file"}
          </span>
        </span>
      </span>
    </>
  );

  return (
    <div className="split-page">
      {selectable ? (
        <button
          type="button"
          className={`split-page-card ${toneClass}`}
          onClick={onPageClick}
          aria-pressed={selected}
          aria-label={`${pageLabel}. ${selected ? "Selected" : "Click to select"}.`}
        >
          {cardContent}
        </button>
      ) : (
        <div className={`split-page-card ${toneClass}`}>{cardContent}</div>
      )}

      {cutState && (
        <button
          type="button"
          className="split-cut-button"
          data-active={cutState === "active" ? "true" : "false"}
          disabled={cutState === "disabled" || busy}
          aria-pressed={cutState === "active"}
          aria-label={
            cutState === "active"
              ? `Remove cut after page ${pageNumber}`
              : `Add cut after page ${pageNumber}`
          }
          title={
            cutState === "disabled"
              ? "Fix the range gaps or errors to edit cuts here"
              : cutState === "active"
                ? `Remove cut after page ${pageNumber}`
                : `Add cut after page ${pageNumber}`
          }
          onClick={onToggleCut}
        >
          <Scissors className="h-3 w-3" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function SplitPdf() {
  const [source, setSource] = useState<LoadedPdf | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [mode, setMode] = useState<SplitMode>("custom");
  const [customRanges, setCustomRanges] = useState("");
  const [pagesPerFile, setPagesPerFile] = useState("2");
  const [selectedPages, setSelectedPages] = useState<Set<number>>(() => new Set());
  const [lastSelectedPage, setLastSelectedPage] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const [namesState, setNamesState] = useState<{
    signature: string;
    names: string[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ completed: number; total: number } | null>(
    null
  );
  const [runError, setRunError] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);
  const [results, setResults] = useState<SplitResults | null>(null);

  const loadSequence = useRef(0);
  const workerRef = useRef<Worker | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const stopWorker = useCallback(() => {
    const worker = workerRef.current;
    if (!worker) return;
    worker.onmessage = null;
    worker.onerror = null;
    worker.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => {
    if (!source) return;
    return () => {
      void source.preview.destroy();
    };
  }, [source]);

  useEffect(
    () => () => {
      const worker = workerRef.current;
      if (!worker) return;
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      workerRef.current = null;
    },
    []
  );

  const loadFile = useCallback(
    async (file: File) => {
      const sequence = loadSequence.current + 1;
      loadSequence.current = sequence;
      stopWorker();
      setBusy(false);
      setProgress(null);
      setCancelled(false);
      setRunError(null);
      setResults(null);
      setLoadError(null);

      if (!file || (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf")) {
        setSource(null);
        setLoadError("Choose a PDF file (.pdf).");
        return;
      }
      if (file.size === 0) {
        setSource(null);
        setLoadError("This PDF file is empty.");
        return;
      }

      setSource(null);
      setLoading(true);
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (sequence !== loadSequence.current) return;
        if (bytes.byteLength === 0) throw new Error("This PDF file is empty.");
        const preview = await openPdfPreview(bytes);
        if (sequence !== loadSequence.current) {
          void preview.destroy();
          return;
        }
        const pageCount = preview.pdf.numPages;
        if (!Number.isInteger(pageCount) || pageCount < 1) {
          void preview.destroy();
          throw new Error("This PDF has no pages.");
        }
        setSource({ file, bytes, preview, pageCount });
        setMode("custom");
        setCustomRanges(`1-${pageCount}`);
        setPagesPerFile(pageCount > 1 ? "2" : "1");
        setSelectedPages(new Set());
        setLastSelectedPage(null);
        setZoom(1);
        setNamesState(null);
      } catch (error) {
        if (sequence !== loadSequence.current) return;
        setSource(null);
        setLoadError(describePdfError(error, "Could not open this PDF."));
      } finally {
        if (sequence === loadSequence.current) setLoading(false);
      }
    },
    [stopWorker]
  );

  usePendingInput("split-pdf", (files) => {
    const file = files[0];
    if (file) void loadFile(file);
  });

  const extractSelected = useMemo(() => {
    if (mode !== "extract") return [] as number[];
    return Array.from(selectedPages).filter((page) =>
      source ? page >= 1 && page <= source.pageCount : true
    );
  }, [mode, selectedPages, source]);
  const extractKey = useMemo(() => extractSelected.join(","), [extractSelected]);

  const planResult = useMemo<SplitPlanResult | null>(() => {
    if (!source) return null;
    return buildSplitPlan({
      mode,
      pageCount: source.pageCount,
      fileName: source.file.name,
      customRanges,
      pagesPerFile,
      selectedPages: extractKey ? extractKey.split(",").map(Number) : [],
    });
  }, [source, mode, customRanges, pagesPerFile, extractKey]);

  const plan = planResult?.ok ? planResult.plan : null;
  const planError = planResult && !planResult.ok ? planResult : null;

  const parsedCustom = useMemo(() => {
    if (!source) return null;
    return parseSplitRanges(customRanges, source.pageCount);
  }, [source, customRanges]);

  const cutStateMap = useMemo(() => {
    const map = new Map<number, "active" | "inactive">();
    if (!source || mode !== "custom" || !parsedCustom?.ok) return map;
    const ranges = parsedCustom.ranges;
    const leftEnds = new Set(ranges.map((range) => range.end));
    const rightStarts = new Set(ranges.map((range) => range.start));
    for (let cut = 1; cut < source.pageCount; cut += 1) {
      if (leftEnds.has(cut) && rightStarts.has(cut + 1)) map.set(cut, "active");
    }
    for (const range of ranges) {
      for (let cut = range.start; cut < range.end; cut += 1) {
        if (!map.has(cut)) map.set(cut, "inactive");
      }
    }
    return map;
  }, [source, mode, parsedCustom]);

  const defaultNames = useMemo(
    () => (plan ? plan.groups.map((group) => group.defaultName) : []),
    [plan]
  );

  const freshResults =
    results && plan && results.signature === plan.signature ? results : null;

  const currentNames = useMemo(() => {
    if (!plan) return [] as string[];
    if (
      namesState?.signature === plan.signature &&
      namesState.names.length === plan.groups.length
    ) {
      return namesState.names;
    }
    return defaultNames;
  }, [plan, namesState, defaultNames]);

  const clearFeedback = () => {
    setCancelled(false);
    setRunError(null);
  };

  const handlePickFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void loadFile(file);
  };

  const handlePageClick = useCallback(
    (pageNumber: number, event: ReactMouseEvent<HTMLButtonElement>) => {
      if (busy || mode !== "extract") return;
      setCancelled(false);
      setRunError(null);
      const useRange = event.shiftKey;
      setSelectedPages((previous) => {
        const next = new Set(previous);
        if (useRange && lastSelectedPage !== null) {
          const low = Math.min(lastSelectedPage, pageNumber);
          const high = Math.max(lastSelectedPage, pageNumber);
          for (let page = low; page <= high; page += 1) next.add(page);
        } else if (next.has(pageNumber)) {
          next.delete(pageNumber);
        } else {
          next.add(pageNumber);
        }
        return next;
      });
      setLastSelectedPage(pageNumber);
    },
    [busy, mode, lastSelectedPage]
  );

  const handleToggleCut = useCallback(
    (pageNumber: number) => {
      if (!source || busy || mode !== "custom" || !parsedCustom?.ok) return;
      setCancelled(false);
      setRunError(null);
      const next = toggleRangeCut(parsedCustom.ranges, pageNumber, source.pageCount);
      if (next === parsedCustom.ranges) return;
      setCustomRanges(serializeRanges(next));
    },
    [source, busy, mode, parsedCustom]
  );

  const cancelSplit = () => {
    if (!workerRef.current) return;
    stopWorker();
    setBusy(false);
    setProgress(null);
    setCancelled(true);
  };

  const runSplit = () => {
    if (!source || !plan || busy) return;
    const signature = plan.signature;
    const jobs = plan.groups.map((group) => ({
      index: group.index,
      pages: group.pages,
    }));

    let worker: Worker;
    try {
      worker = new Worker(
        new URL("../../workers/splitPdf.worker.ts", import.meta.url),
        { type: "module" }
      );
    } catch (error) {
      setRunError(describePdfError(error, "Could not start the PDF worker."));
      return;
    }

    let workerBytes: ArrayBuffer;
    try {
      workerBytes = source.bytes.slice().buffer as ArrayBuffer;
    } catch {
      worker.terminate();
      setRunError("Could not prepare this PDF for splitting.");
      return;
    }

    workerRef.current = worker;
    setBusy(true);
    setProgress({ completed: 0, total: jobs.length });
    setRunError(null);
    setCancelled(false);
    setResults(null);

    worker.onmessage = (event: MessageEvent<SplitWorkerMessage>) => {
      if (workerRef.current !== worker) return;
      const message = event.data;
      if (message.type === "progress") {
        setProgress({ completed: message.completed, total: message.total });
        return;
      }
      if (message.type === "cancelled") {
        stopWorker();
        setBusy(false);
        setProgress(null);
        setCancelled(true);
        return;
      }
      if (message.type === "error") {
        stopWorker();
        setBusy(false);
        setProgress(null);
        setRunError(message.message);
        return;
      }
      stopWorker();
      setBusy(false);
      setProgress(null);
      if (message.files.length !== jobs.length) {
        setRunError("Something went wrong while splitting. Please try again.");
        return;
      }
      const files = message.files
        .slice()
        .sort((a, b) => a.index - b.index)
        .map((file) => {
          const bytes = new Uint8Array(file.bytes);
          return { bytes, size: bytes.byteLength };
        });
      setResults({ signature, files });
    };

    worker.onerror = (event) => {
      if (workerRef.current !== worker) return;
      stopWorker();
      setBusy(false);
      setProgress(null);
      setRunError(
        event.message
          ? describePdfError(new Error(event.message), "Could not split this PDF.")
          : "Could not split this PDF."
      );
    };

    try {
      const request: SplitWorkerRequest = { type: "split", bytes: workerBytes, jobs };
      worker.postMessage(request, [workerBytes]);
    } catch (error) {
      stopWorker();
      setBusy(false);
      setProgress(null);
      setRunError(describePdfError(error, "Could not start the PDF worker."));
    }
  };

  const handleNameChange = (index: number, value: string) => {
    if (!plan) return;
    const base =
      currentNames.length === plan.groups.length
        ? currentNames
        : plan.groups.map((group) => group.defaultName);
    setNamesState({
      signature: plan.signature,
      names: base.map((entry, entryIndex) =>
        entryIndex === index ? value : entry
      ),
    });
  };

  const handleNameBlur = (index: number) => {
    if (!plan) return;
    const fallback = plan.groups[index]?.defaultName ?? "document";
    const base =
      currentNames.length === plan.groups.length
        ? currentNames
        : plan.groups.map((group) => group.defaultName);
    const value = base[index] ?? fallback;
    if (value.trim()) return;
    setNamesState({
      signature: plan.signature,
      names: base.map((entry, entryIndex) =>
        entryIndex === index ? fallback : entry
      ),
    });
  };

  const downloadFile = (index: number) => {
    if (!freshResults || !plan) return;
    const file = freshResults.files[index];
    const group = plan.groups[index];
    if (!file || !group) return;
    const baseName = sanitizePdfBaseName(
      currentNames[index] ?? group.defaultName,
      group.defaultName
    );
    downloadBytes(file.bytes, `${baseName}.pdf`, "application/pdf");
  };

  const downloadZip = () => {
    if (!source || !freshResults || !plan || busy) return;
    const fallbackBase = splitBaseName(source.file.name);
    const fileNames = uniquePdfFileNames(
      plan.groups.map((group, index) => currentNames[index] ?? group.defaultName),
      fallbackBase
    );
    const entries: Record<string, Uint8Array> = {};
    fileNames.forEach((name, index) => {
      const file = freshResults.files[index];
      if (file) entries[name] = file.bytes;
    });
    try {
      const zip = zipSync(entries, { level: 0 });
      downloadBytes(zip, `${fallbackBase}-split.zip`, "application/zip");
    } catch (error) {
      setRunError(
        error instanceof Error ? error.message : "Could not build the ZIP file."
      );
    }
  };

  if (!source) {
    return (
      <div className="space-y-4">
        {loadError && <ErrorBox message={loadError} />}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <section className="bento-card min-w-0 p-4 sm:p-5">
            {loading ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-10 text-center">
                <Loader2
                  className="h-6 w-6 animate-spin text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Reading PDF…
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Loading pages locally in your browser
                </p>
              </div>
            ) : (
              <PdfDropzone
                onFiles={(files) => {
                  const file = files[0];
                  if (file) void loadFile(file);
                }}
                title="Drop a PDF to split"
                hint="Split by ranges, every N pages, every page or selected pages"
              />
            )}
          </section>

          <aside className="bento-card min-w-0 p-4 sm:p-5">
            <h2 className={sectionTitle}>Built for long documents</h2>
            <ul className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--text-secondary)]">
              <li className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Scissors className="h-3 w-3" aria-hidden="true" />
                </span>
                <span>
                  Click between page thumbnails to add or remove cuts, and see
                  each output file colour-coded on the grid.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                <span>
                  Select pages with a click, or Shift-click to select a range
                  for extracted PDFs.
                </span>
              </li>
              <li className="flex gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <FileArchive className="h-3 w-3" aria-hidden="true" />
                </span>
                <span>
                  Splitting runs in a Web Worker — nothing is uploaded, and you
                  can cancel at any time.
                </span>
              </li>
            </ul>
          </aside>
        </div>
      </div>
    );
  }

  const activeMode = MODES.find((option) => option.id === mode) ?? MODES[0];
  const isLargeFile = source.file.size >= LARGE_FILE_BYTES;
  const progressPercent =
    progress && progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;
  const resultTotalSize = freshResults
    ? freshResults.files.reduce((sum, file) => sum + file.size, 0)
    : 0;

  const pageHint =
    mode === "custom"
      ? "Click the scissors between pages to add or remove a cut."
      : mode === "extract"
        ? "Click pages to select · Shift-click selects a range."
        : mode === "every-page"
          ? "Each page becomes its own PDF."
          : "Pages are grouped every N pages. Switch to Custom ranges to move cuts.";

  const statusText = busy
    ? progress && progress.total > 0
      ? progress.completed === 0
        ? "Reading PDF in the worker…"
        : `Splitting file ${progress.completed} of ${progress.total}…`
      : "Splitting…"
    : freshResults
      ? `${freshResults.files.length} file${
          freshResults.files.length === 1 ? "" : "s"
        } ready · ${formatFileSize(resultTotalSize)}`
      : cancelled
        ? "Split cancelled. Adjust options or try again."
        : plan
          ? `${plan.groups.length} file${
              plan.groups.length === 1 ? "" : "s"
            } planned · edit names before or after splitting`
          : "Fix the highlighted issue to see output files.";

  return (
    <div className="space-y-4">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handlePickFile}
        className="hidden"
        aria-label="Choose a different PDF"
      />

      <div className="split-workspace">
        <div className="split-workspace-main">
          <section
            className="bento-card split-workspace-grid min-w-0 p-4 sm:p-5"
            aria-label="PDF pages"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {source.file.name}
                  </h2>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    {source.pageCount} page{source.pageCount === 1 ? "" : "s"} ·{" "}
                    {formatFileSize(source.file.size)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <div
                  className="flex items-center gap-1"
                  role="group"
                  aria-label="Thumbnail zoom"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((value) =>
                        Math.max(0.7, Math.round((value - 0.1) * 10) / 10)
                      )
                    }
                    disabled={zoom <= 0.7}
                    aria-label="Zoom out thumbnails"
                    className={iconButton}
                  >
                    <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    aria-label={`Reset thumbnail zoom. Current zoom ${Math.round(
                      zoom * 100
                    )} percent`}
                    className="inline-flex h-8 min-w-12 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 font-mono text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setZoom((value) =>
                        Math.min(1.6, Math.round((value + 0.1) * 10) / 10)
                      )
                    }
                    disabled={zoom >= 1.6}
                    aria-label="Zoom in thumbnails"
                    className={iconButton}
                  >
                    <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => replaceInputRef.current?.click()}
                  className={secondaryButton}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Change PDF</span>
                </button>
              </div>
            </div>

            {isLargeFile && (
              <p className="mt-3 flex items-start gap-1.5 rounded-xl border border-[var(--warning)] bg-[var(--warning-soft)] px-2.5 py-2 text-[11px] leading-relaxed text-[var(--warning)]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Large PDF ({formatFileSize(source.file.size)}). Splitting runs in
                  a background worker with progress and cancel so this tab stays
                  responsive.
                </span>
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="min-w-0 text-[11px] leading-relaxed text-[var(--text-muted)]">
                {pageHint}
              </p>
              {mode === "extract" && selectedPages.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPages(new Set());
                    setLastSelectedPage(null);
                    clearFeedback();
                  }}
                  disabled={busy}
                  className="text-[11px] font-medium text-[var(--text-muted)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline disabled:opacity-50"
                >
                  Clear {selectedPages.size} selected
                </button>
              )}
            </div>

            <div
              className="split-page-grid mt-4"
              style={{ "--split-zoom": String(zoom) } as CSSProperties}
            >
              {Array.from({ length: source.pageCount }, (_, index) => {
                const pageNumber = index + 1;
                const groupIndex = plan ? plan.pageGroups[index] : null;
                const cutState =
                  mode === "custom" && pageNumber < source.pageCount
                    ? cutStateMap.get(pageNumber) ?? "disabled"
                    : null;
                return (
                  <PageTile
                    key={`${source.file.name}-${source.file.size}-${source.file.lastModified}-${pageNumber}`}
                    pdf={source.preview.pdf}
                    pageNumber={pageNumber}
                    groupIndex={groupIndex}
                    selected={mode === "extract" && selectedPages.has(pageNumber)}
                    selectable={mode === "extract"}
                    cutState={cutState}
                    onPageClick={(event) => handlePageClick(pageNumber, event)}
                    onToggleCut={() => handleToggleCut(pageNumber)}
                    busy={busy}
                  />
                );
              })}
            </div>
          </section>

          <section
            className="bento-card split-workspace-output min-w-0 p-4 sm:p-5"
            aria-labelledby="split-output-heading"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="split-output-heading" className={sectionTitle}>
                  Output files
                </h2>
                <p
                  role="status"
                  aria-live="polite"
                  className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]"
                >
                  {statusText}
                </p>
              </div>
              <button
                type="button"
                onClick={downloadZip}
                disabled={!freshResults || busy}
                className={primaryButton}
              >
                <FolderArchive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download ZIP</span>
              </button>
            </div>

            {plan ? (
              <ul className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {plan.groups.map((group, index) => {
                  const file = freshResults?.files[index];
                  const name = currentNames[index] ?? group.defaultName;
                  const pageWord = group.pages.length === 1 ? "Page" : "Pages";
                  return (
                    <li
                      key={`${plan.signature}-${group.index}`}
                      className={`split-output-item split-tone-${index % 8}`}
                    >
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="split-file-dot ml-1" aria-hidden="true" />
                        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1.5 focus-within:border-[var(--accent-primary)]">
                          <input
                            value={name}
                            onChange={(event) =>
                              handleNameChange(index, event.target.value)
                            }
                            onBlur={() => handleNameBlur(index)}
                            maxLength={120}
                            spellCheck={false}
                            autoComplete="off"
                            aria-label={`File name for ${pageWord.toLowerCase()} ${group.label}`}
                            className="min-w-0 flex-1 bg-transparent font-mono text-base leading-tight text-[var(--text-primary)] outline-none"
                          />
                          <span className="shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
                            .pdf
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => downloadFile(index)}
                          disabled={!file || busy}
                          aria-label={`Download ${
                            sanitizePdfBaseName(name, group.defaultName)
                          }.pdf`}
                          className={`${secondaryButton} shrink-0 px-2.5 py-2`}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="sr-only sm:not-sr-only">Download</span>
                        </button>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 pl-5 text-[11px] text-[var(--text-muted)]">
                        <span>
                          {pageWord} {group.label} · {group.pages.length} page
                          {group.pages.length === 1 ? "" : "s"}
                        </span>
                        <span className="font-mono">
                          {file ? formatFileSize(file.size) : "Not split yet"}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-[var(--text-muted)]">
                Enter valid ranges to preview output files.
              </p>
            )}
          </section>
        </div>

        <aside className="split-workspace-options min-w-0">
          <section
            className="bento-card min-w-0 p-4 sm:p-5"
            aria-labelledby="split-options-heading"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="split-options-heading" className={sectionTitle}>
                Split options
              </h2>
              {plan && (
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {plan.groups.length} file{plan.groups.length === 1 ? "" : "s"} ·{" "}
                  {plan.coveredPages} page{plan.coveredPages === 1 ? "" : "s"}
                </span>
              )}
            </div>

            <div
              role="group"
              aria-label="Split mode"
              className="mt-3 grid grid-cols-2 gap-2"
            >
              {MODES.map((option) => {
                const Icon = option.icon;
                const active = mode === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={busy}
                    aria-pressed={active}
                    title={option.description}
                    onClick={() => {
                      setMode(option.id);
                      clearFeedback();
                    }}
                    className={`flex min-h-10 min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                      active
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 leading-tight">{option.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
              {activeMode.description}
            </p>

            <div className="mt-4">
              {mode === "custom" && (
                <div className="space-y-1.5">
                  <label htmlFor="split-ranges" className="block text-xs font-medium text-[var(--text-secondary)]">
                    Ranges — each range becomes one PDF
                  </label>
                  <textarea
                    id="split-ranges"
                    rows={2}
                    value={customRanges}
                    disabled={busy}
                    onChange={(event) => {
                      setCustomRanges(event.target.value);
                      clearFeedback();
                    }}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={Boolean(planError && planError.code === "invalid")}
                    aria-describedby={
                      planError && planError.code === "invalid"
                        ? "split-ranges-error"
                        : "split-ranges-help"
                    }
                    placeholder="1-3, 4-6, 7"
                    className={`${fieldClass} resize-y ${
                      planError && planError.code === "invalid"
                        ? "border-[var(--danger)]"
                        : ""
                    }`}
                  />
                  {planError && planError.code === "invalid" ? (
                    <p
                      id="split-ranges-error"
                      role="alert"
                      className="text-xs text-[var(--danger)]"
                    >
                      {planError.error}
                    </p>
                  ) : (
                    <p id="split-ranges-help" className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                      Example: 1-3, 4-6, 7. Click a scissors marker between pages
                      to add or remove a cut.
                    </p>
                  )}
                </div>
              )}

              {mode === "every-n" && (
                <div className="space-y-1.5">
                  <label htmlFor="split-chunk" className="block text-xs font-medium text-[var(--text-secondary)]">
                    Pages per output file
                  </label>
                  <input
                    id="split-chunk"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={pagesPerFile}
                    disabled={busy}
                    onChange={(event) => {
                      setPagesPerFile(event.target.value);
                      clearFeedback();
                    }}
                    aria-invalid={Boolean(planError && planError.code === "invalid")}
                    aria-describedby={
                      planError && planError.code === "invalid"
                        ? "split-chunk-error"
                        : "split-chunk-help"
                    }
                    className={`${fieldClass} ${
                      planError && planError.code === "invalid"
                        ? "border-[var(--danger)]"
                        : ""
                    }`}
                  />
                  {planError && planError.code === "invalid" ? (
                    <p
                      id="split-chunk-error"
                      role="alert"
                      className="text-xs text-[var(--danger)]"
                    >
                      {planError.error}
                    </p>
                  ) : (
                    <p id="split-chunk-help" className="text-[11px] leading-relaxed text-[var(--text-muted)]">
                      For example, 2 creates files for pages 1-2, 3-4, 5-6 and
                      so on.
                    </p>
                  )}
                </div>
              )}

              {mode === "every-page" && (
                <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  This PDF will be split into {source.pageCount} separate file
                  {source.pageCount === 1 ? "" : "s"}, one for each page.
                </p>
              )}

              {mode === "extract" && (
                <div className="space-y-1.5">
                  <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {selectedPages.size === 0
                      ? "Click pages in the grid to select them. Shift-click selects a whole range."
                      : `${selectedPages.size} page${
                          selectedPages.size === 1 ? "" : "s"
                        } selected and will be combined into one PDF.`}
                  </p>
                  {planError && planError.code === "selection" && (
                    <p role="status" className="text-[11px] text-[var(--text-muted)]">
                      {planError.error}
                    </p>
                  )}
                </div>
              )}
            </div>

            {plan && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-[11px] text-[var(--text-secondary)]">
                <span>
                  {plan.groups.length} output file
                  {plan.groups.length === 1 ? "" : "s"}
                </span>
                <span className="font-mono text-[var(--text-muted)]">
                  {plan.coveredPages === source.pageCount
                    ? "All pages"
                    : `${plan.coveredPages} of ${source.pageCount} pages`}
                </span>
              </div>
            )}

            {(busy || cancelled || runError) && (
              <div className="mt-4 space-y-2" aria-live="polite">
                {busy && (
                  <div className="space-y-1.5" role="status">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                      <span>
                        {progress && progress.completed > 0
                          ? `Splitting ${progress.completed} of ${progress.total}`
                          : "Reading PDF in the worker…"}
                      </span>
                      <span className="font-mono">{progressPercent}%</span>
                    </div>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-[var(--border-subtle)]"
                      role="progressbar"
                      aria-label="Split progress"
                      aria-valuemin={0}
                      aria-valuemax={progress?.total ?? plan?.groups.length ?? 0}
                      aria-valuenow={progress?.completed ?? 0}
                    >
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-[width]"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
                {busy && (
                  <button
                    type="button"
                    onClick={cancelSplit}
                    className={`${secondaryButton} w-full`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Cancel split
                  </button>
                )}
                {!busy && cancelled && !runError && (
                  <p
                    role="status"
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-secondary)]"
                  >
                    Split cancelled. Nothing was downloaded.
                  </p>
                )}
                {runError && <ErrorBox message={runError} />}
              </div>
            )}

            <button
              type="button"
              onClick={runSplit}
              disabled={!plan || busy}
              className={`${primaryButton} mt-4 hidden w-full lg:inline-flex`}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {busy
                  ? "Splitting…"
                  : `Split PDF${
                      plan
                        ? ` into ${plan.groups.length} file${
                            plan.groups.length === 1 ? "" : "s"
                          }`
                        : ""
                    }`}
              </span>
            </button>
          </section>
        </aside>
      </div>

      <div className="sticky bottom-3 z-30 lg:hidden">
        <div className="bento-card split-sticky-action flex items-center gap-3 bg-[var(--bg-card)] p-2.5">
          <div className="min-w-0 flex-1">
            {busy ? (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span className="truncate">
                    {progress && progress.completed > 0
                      ? `Splitting ${progress.completed}/${progress.total}`
                      : "Reading PDF…"}
                  </span>
                  <span className="shrink-0 font-mono">{progressPercent}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-[width]"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {plan
                    ? `${plan.groups.length} file${
                        plan.groups.length === 1 ? "" : "s"
                      } ready to split`
                    : "Fix the ranges to continue"}
                </div>
                <div
                  className={`truncate text-[11px] ${
                    runError ? "text-[var(--danger)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  {runError
                    ? runError
                    : cancelled
                      ? "Split cancelled."
                      : plan
                        ? `${plan.coveredPages} of ${source.pageCount} pages`
                        : planError?.error ?? ""}
                </div>
              </>
            )}
          </div>
          {busy ? (
            <button
              type="button"
              onClick={cancelSplit}
              className={`${secondaryButton} shrink-0`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={runSplit}
              disabled={!plan}
              className={`${primaryButton} shrink-0`}
            >
              <Scissors className="h-3.5 w-3.5" aria-hidden="true" />
              Split
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
