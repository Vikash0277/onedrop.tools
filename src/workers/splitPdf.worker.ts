import { PDFDocument } from "@cantoo/pdf-lib";
import {
  describePdfError,
  type SplitWorkerMessage,
  type SplitWorkerRequest,
} from "../lib/splitPdf";

interface WorkerScope {
  onmessage: ((event: MessageEvent<SplitWorkerRequest>) => void) | null;
  postMessage: (message: SplitWorkerMessage, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerScope;
let cancelled = false;

scope.onmessage = (event) => {
  const message = event.data;
  if (message.type === "cancel") {
    cancelled = true;
    return;
  }
  void runSplit(message.bytes, message.jobs);
};

async function runSplit(
  buffer: ArrayBuffer,
  jobs: { index: number; pages: number[] }[]
): Promise<void> {
  cancelled = false;
  const total = jobs.length;
  scope.postMessage({ type: "progress", completed: 0, total });

  try {
    const bytes = new Uint8Array(buffer);
    if (bytes.byteLength === 0) {
      throw new Error("This PDF file is empty.");
    }

    let source: PDFDocument;
    try {
      source = await PDFDocument.load(bytes, {
        ignoreEncryption: false,
        updateMetadata: false,
      });
    } catch (error) {
      throw new Error(describePdfError(error, "Could not read this PDF."));
    }

    const pageCount = source.getPageCount();
    if (pageCount < 1) {
      throw new Error("This PDF has no pages.");
    }

    const files: { index: number; bytes: ArrayBuffer }[] = [];

    for (const job of jobs) {
      if (cancelled) {
        scope.postMessage({ type: "cancelled" });
        return;
      }
      if (job.pages.length === 0) {
        throw new Error("An output file needs at least one page.");
      }
      const invalidPage = job.pages.find(
        (page) => !Number.isInteger(page) || page < 1 || page > pageCount
      );
      if (invalidPage !== undefined) {
        throw new Error(
          `Page ${invalidPage} is out of bounds — this PDF has ${pageCount} page${
            pageCount === 1 ? "" : "s"
          }.`
        );
      }

      const output = await PDFDocument.create({ updateMetadata: false });
      output.setProducer("tooldrop");
      output.setCreator("tooldrop");
      const copied = await output.copyPages(
        source,
        job.pages.map((page) => page - 1)
      );
      copied.forEach((page) => output.addPage(page));
      const saved = await output.save({ useObjectStreams: true });
      const copy = saved.buffer.slice(
        saved.byteOffset,
        saved.byteOffset + saved.byteLength
      ) as ArrayBuffer;

      files.push({ index: job.index, bytes: copy });
      scope.postMessage({
        type: "progress",
        completed: files.length,
        total,
      });
    }

    if (cancelled) {
      scope.postMessage({ type: "cancelled" });
      return;
    }

    const transfer = files.map((file) => file.bytes);
    scope.postMessage({ type: "done", files }, transfer);
  } catch (error) {
    scope.postMessage({
      type: "error",
      message: describePdfError(error, "Could not split this PDF."),
    });
  }
}
