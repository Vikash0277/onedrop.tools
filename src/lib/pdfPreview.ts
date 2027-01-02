import type { PDFDocumentProxy } from "pdfjs-dist";
import { describePdfError } from "@/lib/splitPdf";

export interface PdfPreviewDocument {
  pdf: PDFDocumentProxy;
  destroy: () => Promise<void>;
}

export interface PdfThumbnail {
  blob: Blob;
  width: number;
  height: number;
}

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((module) => {
      module.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      return module;
    });
  }
  return pdfjsPromise;
}

export async function openPdfPreview(bytes: Uint8Array): Promise<PdfPreviewDocument> {
  if (!bytes || bytes.byteLength === 0) {
    throw new Error("This PDF file is empty.");
  }
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
    iccUrl: "/pdfjs/iccs/",
  });

  try {
    const pdf = await loadingTask.promise;
    return {
      pdf,
      destroy: async () => {
        await loadingTask.destroy().catch(() => undefined);
      },
    };
  } catch (error) {
    await loadingTask.destroy().catch(() => undefined);
    throw new Error(describePdfError(error, "Could not open this PDF."));
  }
}

class RenderGate {
  private active = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly limit: number) {}

  async acquire(): Promise<void> {
    if (this.active < this.limit) {
      this.active += 1;
      return;
    }
    await new Promise<void>((resolve) => {
      this.queue.push(resolve);
    });
  }

  release(): void {
    const next = this.queue.shift();
    if (next) {
      next();
      return;
    }
    this.active = Math.max(0, this.active - 1);
  }
}

const renderGate = new RenderGate(3);

export async function renderPdfThumbnail(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  targetWidth = 360
): Promise<PdfThumbnail> {
  await renderGate.acquire();
  try {
    const page = await pdf.getPage(pageNumber);
    try {
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.max(
        0.05,
        Math.min(targetWidth / baseViewport.width, 900 / baseViewport.height)
      );
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Canvas 2D is unavailable in this browser.");
      }
      const paperColor = getComputedStyle(document.documentElement)
        .getPropertyValue("--output-paper")
        .trim();
      context.fillStyle = paperColor || "white";
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Could not render this page preview."));
          },
          "image/jpeg",
          0.86
        );
      });
      return { blob, width: canvas.width, height: canvas.height };
    } finally {
      page.cleanup();
    }
  } finally {
    renderGate.release();
  }
}
