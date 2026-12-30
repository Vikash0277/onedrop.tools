import type {
  FaceLandmarker,
  ImageSegmenter,
  MPMask,
  NormalizedLandmark,
  WasmFileset,
} from "@mediapipe/tasks-vision";
import { clamp, type Point } from "@/lib/passportPhoto";

type VisionModule = typeof import("@mediapipe/tasks-vision");

const WASM_BASE_PATH = "/mediapipe/wasm";
const FACE_MODEL_PATH = "/mediapipe/models/face_landmarker.task";
const SELFIE_MODEL_PATH = "/mediapipe/models/selfie_segmenter.tflite";

let visionModulePromise: Promise<VisionModule> | null = null;
let filesetPromise: Promise<WasmFileset> | null = null;
let faceLandmarkerPromise: Promise<FaceLandmarker> | null = null;
let selfieSegmenterPromise: Promise<ImageSegmenter> | null = null;

function loadVisionModule(): Promise<VisionModule> {
  if (!visionModulePromise) {
    visionModulePromise = import("@mediapipe/tasks-vision").catch((error) => {
      visionModulePromise = null;
      throw error;
    });
  }
  return visionModulePromise;
}

function loadFileset(): Promise<WasmFileset> {
  if (!filesetPromise) {
    filesetPromise = loadVisionModule()
      .then((vision) => vision.FilesetResolver.forVisionTasks(WASM_BASE_PATH))
      .catch((error) => {
        filesetPromise = null;
        throw error;
      });
  }
  return filesetPromise;
}

async function getFaceLandmarker(): Promise<FaceLandmarker> {
  if (!faceLandmarkerPromise) {
    faceLandmarkerPromise = (async () => {
      const [vision, fileset] = await Promise.all([
        loadVisionModule(),
        loadFileset(),
      ]);
      return vision.FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: FACE_MODEL_PATH,
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        numFaces: 1,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      });
    })().catch((error) => {
      faceLandmarkerPromise = null;
      throw error;
    });
  }
  return faceLandmarkerPromise;
}

async function getSelfieSegmenter(): Promise<ImageSegmenter> {
  if (!selfieSegmenterPromise) {
    selfieSegmenterPromise = (async () => {
      const [vision, fileset] = await Promise.all([
        loadVisionModule(),
        loadFileset(),
      ]);
      return vision.ImageSegmenter.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath: SELFIE_MODEL_PATH,
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        outputCategoryMask: true,
        outputConfidenceMasks: true,
      });
    })().catch((error) => {
      selfieSegmenterPromise = null;
      throw error;
    });
  }
  return selfieSegmenterPromise;
}

/**
 * Detect facial landmarks for the largest/first face. Returns normalised
 * points, or null when no face is found.
 */
export async function detectFaceLandmarks(
  image: TexImageSource
): Promise<Point[] | null> {
  const landmarker = await getFaceLandmarker();
  const result = landmarker.detect(image);
  const face: NormalizedLandmark[] | undefined = result.faceLandmarks[0];
  if (!face || face.length === 0) return null;
  return face.map((landmark) => ({ x: landmark.x, y: landmark.y }));
}

export interface PersonMask {
  width: number;
  height: number;
  /** Person/foreground confidence per pixel, 0 (background) to 1 (person). */
  data: Float32Array;
}

function averageRegion(
  data: Float32Array,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): number {
  const startX = Math.max(0, Math.floor(x0 * width));
  const endX = Math.min(width, Math.ceil(x1 * width));
  const startY = Math.max(0, Math.floor(y0 * height));
  const endY = Math.min(height, Math.ceil(y1 * height));
  let sum = 0;
  let count = 0;
  for (let y = startY; y < endY; y += 1) {
    for (let x = startX; x < endX; x += 1) {
      sum += data[y * width + x];
      count += 1;
    }
  }
  return count > 0 ? sum / count : 0;
}

function maskToPersonConfidence(mask: MPMask): PersonMask | null {
  const width = mask.width;
  const height = mask.height;
  if (width <= 0 || height <= 0) return null;

  let source: Float32Array | Uint8Array;
  let isEightBit = false;
  if (mask.hasFloat32Array()) {
    source = mask.getAsFloat32Array();
  } else if (mask.hasUint8Array()) {
    source = mask.getAsUint8Array();
    isEightBit = true;
  } else {
    return null;
  }

  let maxValue = 0;
  for (let i = 0; i < source.length; i += 1) {
    if (source[i] > maxValue) maxValue = source[i];
  }
  const scale = isEightBit && maxValue > 1 ? 255 : 1;

  const data = new Float32Array(width * height);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = clamp((source[i] ?? 0) / scale, 0, 1);
  }

  // Models can put the person class in either channel (or use 0/1 labels).
  // The subject is normally near the centre of a portrait while the corners
  // are background, so orient the mask accordingly.
  const center = averageRegion(data, width, height, 0.25, 0.2, 0.75, 0.8);
  const border =
    (averageRegion(data, width, height, 0, 0, 1, 0.1) +
      averageRegion(data, width, height, 0, 0.9, 1, 1) +
      averageRegion(data, width, height, 0, 0, 0.1, 1) +
      averageRegion(data, width, height, 0.9, 0, 1, 1)) /
    4;
  if (center < border) {
    for (let i = 0; i < data.length; i += 1) {
      data[i] = 1 - data[i];
    }
  }

  return { width, height, data };
}

/**
 * Segment the person in the photo with the MediaPipe Selfie Segmenter and
 * return a foreground confidence mask.
 */
export async function segmentPersonMask(
  image: TexImageSource
): Promise<PersonMask> {
  const segmenter = await getSelfieSegmenter();
  const result = segmenter.segment(image);
  try {
    const candidates: PersonMask[] = [];
    for (const mask of result.confidenceMasks ?? []) {
      const converted = maskToPersonConfidence(mask);
      if (converted) candidates.push(converted);
    }
    if (result.categoryMask) {
      const converted = maskToPersonConfidence(result.categoryMask);
      if (converted) candidates.push(converted);
    }
    if (candidates.length === 0) {
      throw new Error("The background model returned no mask.");
    }
    // Pick the mask with the clearest separation between subject and border.
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const candidate of candidates) {
      const center = averageRegion(
        candidate.data,
        candidate.width,
        candidate.height,
        0.25,
        0.2,
        0.75,
        0.8
      );
      const corner =
        (averageRegion(candidate.data, candidate.width, candidate.height, 0, 0, 0.12, 0.12) +
          averageRegion(candidate.data, candidate.width, candidate.height, 0.88, 0, 1, 0.12) +
          averageRegion(candidate.data, candidate.width, candidate.height, 0, 0.88, 0.12, 1) +
          averageRegion(candidate.data, candidate.width, candidate.height, 0.88, 0.88, 1, 1)) /
        4;
      const score = center - corner;
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    }
    return best;
  } finally {
    result.close();
  }
}
