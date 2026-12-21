import {
  IMAGE_FORMATS,
  formatBytes,
  isImageMime,
  outputFileName,
  processImageFile,
  type ImageMime,
} from "@/lib/image";
import type {
  EngineInput,
  EngineIssue,
  EngineOutput,
  ToolEngine,
} from "./types";
import {
  EngineError,
  assertValid,
  isAbortError,
  reportProgress,
  throwIfAborted,
} from "./runtime";

export type ImageCompressFormat = "auto" | ImageMime;

export interface ImageCompressOptions {
  format: ImageCompressFormat;
  quality: number;
  maxWidth?: number;
  background: string;
}

export interface ImageCompressData {
  outputMime: ImageMime;
  width: number;
  height: number;
  origWidth: number;
  origHeight: number;
  originalSize: number;
  outputSize: number;
  savedPercent: number;
}

export function resolveOutputMime(
  file: Pick<File, "type">,
  choice: ImageCompressFormat
): ImageMime {
  if (choice !== "auto") return choice;
  return isImageMime(file.type) ? file.type : "image/jpeg";
}

export function validateImageCompressInput(
  input: EngineInput,
  options: ImageCompressOptions
): EngineIssue[] {
  const issues: EngineIssue[] = [];

  if (!input.files || input.files.length === 0) {
    issues.push({
      code: "no-files",
      message: "Add at least one image to compress.",
    });
  }

  if (options.format !== "auto" && !isImageMime(options.format)) {
    issues.push({
      code: "invalid-format",
      message: "Choose WebP, JPG, PNG, or keep the original format.",
    });
  }

  if (!Number.isFinite(options.quality) || options.quality < 0.1 || options.quality > 1) {
    issues.push({
      code: "invalid-quality",
      message: "Quality must be between 10% and 100%.",
    });
  }

  if (
    options.maxWidth !== undefined &&
    (!Number.isFinite(options.maxWidth) || options.maxWidth < 1)
  ) {
    issues.push({
      code: "invalid-max-width",
      message: "Max width must be a positive number.",
    });
  }

  return issues;
}

export const imageCompressEngine: ToolEngine<
  EngineInput,
  ImageCompressOptions,
  EngineOutput<ImageCompressData>
> = {
  id: "image.compress",
  inputKinds: ["files"],
  defaultOptions: {
    format: "image/webp",
    quality: 0.7,
    background: "#ffffff",
  },
  validate: validateImageCompressInput,
  async run(input, options, ctx) {
    const issues = validateImageCompressInput(input, options);
    assertValid(issues);

    const files = input.files ?? [];
    const outputs: EngineOutput<ImageCompressData>[] = [];
    let totalOriginal = 0;
    let totalOutput = 0;

    for (let index = 0; index < files.length; index += 1) {
      throwIfAborted(ctx.signal);
      const file = files[index];
      reportProgress(ctx, {
        phase: "processing",
        completed: index,
        total: files.length,
        label: file.name,
      });

      const outputMime = resolveOutputMime(file, options.format);

      try {
        const result = await processImageFile(file, {
          mime: outputMime,
          quality: options.quality,
          maxWidth: options.maxWidth,
          background:
            outputMime === "image/jpeg" ? options.background : undefined,
        });
        throwIfAborted(ctx.signal);

        const savedPercent =
          file.size > 0
            ? Math.round(((file.size - result.blob.size) / file.size) * 100)
            : 0;
        totalOriginal += file.size;
        totalOutput += result.blob.size;

        outputs.push({
          id: `file-${index}`,
          kind: "blob",
          label: file.name,
          blob: result.blob,
          fileName: outputFileName(file.name, outputMime),
          mimeType: IMAGE_FORMATS[outputMime].mime,
          data: {
            outputMime,
            width: result.width,
            height: result.height,
            origWidth: result.origWidth,
            origHeight: result.origHeight,
            originalSize: file.size,
            outputSize: result.blob.size,
            savedPercent,
          },
        });
      } catch (error) {
        if (isAbortError(error)) throw error;
        throw new EngineError([
          {
            code: "image-failed",
            path: file.name,
            message:
              error instanceof Error
                ? error.message
                : `Could not process ${file.name}.`,
          },
        ]);
      }
    }

    reportProgress(ctx, {
      phase: "finishing",
      completed: files.length,
      total: files.length,
      label: "Done",
    });

    return {
      outputs,
      stats: [
        { label: "Input", value: formatBytes(totalOriginal) },
        { label: "Output", value: formatBytes(totalOutput) },
      ],
    };
  },
};
