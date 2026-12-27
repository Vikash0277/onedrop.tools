export interface AvifEncodeOptions {
  quality?: number;
  qualityAlpha?: number;
  denoiseLevel?: number;
  tileColsLog2?: number;
  tileRowsLog2?: number;
  speed?: number;
  subsample?: number;
  chromaDeltaQ?: boolean;
  sharpness?: number;
  tune?: number;
  enableSharpYUV?: boolean;
  bitDepth?: number;
  lossless?: boolean;
}

const DEFAULT_AVIF_OPTIONS: Required<AvifEncodeOptions> = {
  quality: 50,
  qualityAlpha: -1,
  denoiseLevel: 0,
  tileColsLog2: 0,
  tileRowsLog2: 0,
  speed: 6,
  subsample: 1,
  chromaDeltaQ: false,
  sharpness: 0,
  tune: 0,
  enableSharpYUV: false,
  bitDepth: 8,
  lossless: false,
};

interface AvifEncoderModule {
  encode: (
    data: Uint8Array,
    width: number,
    height: number,
    options: Required<AvifEncodeOptions>
  ) => Uint8Array | null;
}

interface AvifDecoderModule {
  decode: (buffer: ArrayBuffer, bitDepth: number) => ImageData | null;
}

type EmscriptenFactory<T> = (opts: {
  noInitialRun: boolean;
  wasmBinary: ArrayBuffer;
}) => Promise<T>;

const runtimeImport = new Function("url", "return import(url)") as <T>(
  url: string
) => Promise<T>;

let encoderModulePromise: Promise<AvifEncoderModule> | null = null;
let decoderModulePromise: Promise<AvifDecoderModule> | null = null;

async function getAvifEncoder() {
  if (!encoderModulePromise) {
    encoderModulePromise = (async () => {
      const [mod, wasmRes] = await Promise.all([
        runtimeImport<{ default: EmscriptenFactory<AvifEncoderModule> }>(
          "/avif/avif_enc.js"
        ),
        fetch("/avif/avif_enc.wasm"),
      ]);
      if (!wasmRes.ok) throw new Error("AVIF encoder file could not be loaded.");
      const wasmBinary = await wasmRes.arrayBuffer();
      return mod.default({ noInitialRun: true, wasmBinary });
    })();
  }
  let emModule: AvifEncoderModule;
  try {
    emModule = await encoderModulePromise;
  } catch (error) {
    encoderModulePromise = null;
    throw error;
  }
  return async (data: ImageData, options: AvifEncodeOptions = {}) => {
    const merged = { ...DEFAULT_AVIF_OPTIONS, ...options };
    const output = emModule.encode(
      new Uint8Array(data.data.buffer),
      data.width,
      data.height,
      merged
    );
    if (!output) throw new Error("Encoding error.");
    return output.slice().buffer;
  };
}

export async function encodeAvif(
  data: ImageData,
  options: AvifEncodeOptions = {}
): Promise<ArrayBuffer> {
  const encode = await getAvifEncoder();
  return encode(data, options);
}

export async function decodeAvif(buffer: ArrayBuffer): Promise<ImageData> {
  if (!decoderModulePromise) {
    decoderModulePromise = (async () => {
      const [mod, wasmRes] = await Promise.all([
        runtimeImport<{ default: EmscriptenFactory<AvifDecoderModule> }>(
          "/avif/avif_dec.js"
        ),
        fetch("/avif/avif_dec.wasm"),
      ]);
      if (!wasmRes.ok) throw new Error("AVIF decoder file could not be loaded.");
      const wasmBinary = await wasmRes.arrayBuffer();
      return mod.default({ noInitialRun: true, wasmBinary });
    })();
  }
  let emModule: AvifDecoderModule;
  try {
    emModule = await decoderModulePromise;
  } catch (error) {
    decoderModulePromise = null;
    throw error;
  }
  const decoded = emModule.decode(buffer, 8);
  if (!decoded) throw new Error("The AVIF image could not be decoded.");
  return decoded;
}
