export interface RenderedPdfPage {
  pageNumber: number;
  blob: Blob;
  width: number;
  height: number;
}

export interface RenderPdfOptions {
  mime: "image/jpeg" | "image/png";
  scale?: number;
  quality?: number;
  onProgress?: (done: number, total: number) => void;
  shouldCancel?: () => boolean;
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

/**
 * Render every page of a PDF to JPEG or PNG blobs in the browser.
 * Uses the self-hosted pdf.js worker and assets under /pdfjs.
 */
export async function renderPdfToImages(
  bytes: Uint8Array,
  options: RenderPdfOptions
): Promise<RenderedPdfPage[]> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(),
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
    iccUrl: "/pdfjs/iccs/",
  });

  const pdf = await loadingTask.promise;
  const results: RenderedPdfPage[] = [];
  const scale = Math.min(Math.max(options.scale ?? 1.5, 0.5), 4);

  try {
    for (let pageIndex = 1; pageIndex <= pdf.numPages; pageIndex += 1) {
      if (options.shouldCancel?.()) {
        throw new Error("Rendering was cancelled.");
      }

      const page = await pdf.getPage(pageIndex);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext("2d");
      if (!context) {
        throw new Error("Canvas 2D is unavailable in this browser.");
      }
      if (options.mime === "image/jpeg") {
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({
        canvas,
        canvasContext: context,
        viewport,
      }).promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error("Could not encode the rendered page."));
          },
          options.mime,
          options.mime === "image/jpeg" ? options.quality ?? 0.9 : undefined
        );
      });

      results.push({
        pageNumber: pageIndex,
        blob,
        width: canvas.width,
        height: canvas.height,
      });
      page.cleanup();
      options.onProgress?.(pageIndex, pdf.numPages);
    }
  } finally {
    await loadingTask.destroy().catch(() => undefined);
  }

  return results;
}
