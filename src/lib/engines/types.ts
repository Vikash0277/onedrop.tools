export type EngineInputKind = "text" | "files";

export interface EngineInput {
  text?: string;
  files?: File[];
  sourceName?: string;
  mimeType?: string;
}

export interface EngineIssue {
  code: string;
  message: string;
  path?: string;
}

export type EngineProgressPhase =
  | "reading"
  | "processing"
  | "encoding"
  | "finishing";

export interface EngineProgress {
  phase: EngineProgressPhase;
  completed: number;
  total: number;
  label?: string;
}

export interface EngineContext {
  signal: AbortSignal;
  onProgress?: (progress: EngineProgress) => void;
}

export interface EngineOutput<TData = unknown> {
  id: string;
  kind: "text" | "blob";
  label: string;
  text?: string;
  blob?: Blob;
  fileName?: string;
  mimeType?: string;
  data?: TData;
}

export interface EngineStat {
  label: string;
  value: string;
}

export interface EngineResult<
  TOutput extends EngineOutput = EngineOutput,
> {
  outputs: TOutput[];
  stats?: EngineStat[];
  warnings?: string[];
}

export interface EnginePreset<TOptions> {
  id: string;
  label: string;
  options: Partial<TOptions>;
}

export interface ToolEngine<
  TInput extends EngineInput = EngineInput,
  TOptions = Record<string, never>,
  TOutput extends EngineOutput = EngineOutput,
> {
  /** Stable engine identifier, independent of the public tool slug. */
  id: string;
  inputKinds: readonly EngineInputKind[];
  defaultOptions: TOptions;
  presets?: readonly EnginePreset<TOptions>[];
  validate(input: TInput, options: TOptions): EngineIssue[];
  run(
    input: TInput,
    options: TOptions,
    ctx: EngineContext
  ): Promise<EngineResult<TOutput>>;
}
