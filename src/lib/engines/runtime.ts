import type {
  EngineContext,
  EngineInput,
  EngineIssue,
  EngineOutput,
  EngineProgress,
  EngineResult,
  ToolEngine,
} from "./types";

export class EngineError extends Error {
  readonly issues: readonly EngineIssue[];

  constructor(issues: readonly EngineIssue[]) {
    super(issues.map((issue) => issue.message).join(" ") || "Engine failed.");
    this.name = "EngineError";
    this.issues = issues;
  }
}

export function assertValid(issues: readonly EngineIssue[]): void {
  if (issues.length > 0) {
    throw new EngineError(issues);
  }
}

export function createEngineContext(
  signal?: AbortSignal,
  onProgress?: (progress: EngineProgress) => void
): EngineContext {
  return {
    signal: signal ?? new AbortController().signal,
    onProgress,
  };
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (!signal?.aborted) return;
  const error = new Error("Operation cancelled.");
  error.name = "AbortError";
  throw error;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

export function reportProgress(
  ctx: EngineContext,
  progress: EngineProgress
): void {
  ctx.onProgress?.(progress);
}

/** Validate and execute an engine with its defaults filled in. */
export async function executeEngine<
  TInput extends EngineInput,
  TOptions,
  TOutput extends EngineOutput,
>(
  engine: ToolEngine<TInput, TOptions, TOutput>,
  input: TInput,
  options?: TOptions,
  ctx?: EngineContext
): Promise<EngineResult<TOutput>> {
  const resolvedOptions = options ?? engine.defaultOptions;
  assertValid(engine.validate(input, resolvedOptions));
  return engine.run(input, resolvedOptions, ctx ?? createEngineContext());
}
