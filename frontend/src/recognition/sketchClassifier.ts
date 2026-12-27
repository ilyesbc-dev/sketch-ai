import type * as TF from '@tensorflow/tfjs';
import type { ModelStatus, Prediction, SketchDiagnostics } from '../types';

const MODEL_URL = '/models/doodlenet/model.json';
const CLASSES_URL = '/models/doodlenet/class_names.txt';

// Minimum top confidence required for the AI to claim recognition
export const CONFIDENCE_THRESHOLD = 0.22;

export class SketchClassifier {
  private model: TF.LayersModel | null = null;
  private runtime: typeof TF | null = null;
  private classes: string[] = [];
  private status: ModelStatus = { state: 'idle' };
  private loadingPromise: Promise<ModelStatus> | null = null;
  private isInferring = false;

  getStatus(): ModelStatus {
    return this.status;
  }

  getClasses(): string[] {
    return this.classes;
  }

  async load(onStatus?: (s: ModelStatus) => void): Promise<ModelStatus> {
    if (this.status.state === 'ready' && this.model) {
      return this.status;
    }
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      this.status = { state: 'loading', message: 'Loading Quick, Draw! CNN…' };
      onStatus?.(this.status);

      try {
        const tf = await import('@tensorflow/tfjs');
        this.runtime = tf;
        await tf.ready();
        // Keep WebGL if available, otherwise CPU for ordinary laptops
        if (tf.getBackend() !== 'webgl' && tf.getBackend() !== 'cpu') {
          await tf.setBackend('cpu');
        }

        const [loadedModel, classesRes] = await Promise.all([
          tf.loadLayersModel(MODEL_URL),
          fetch(CLASSES_URL),
        ]);

        if (!classesRes.ok) {
          throw new Error(`Could not load class names (HTTP ${classesRes.status})`);
        }
        const text = await classesRes.text();
        const classNames = text
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean);

        if (classNames.length !== 345 || new Set(classNames).size !== 345) {
          loadedModel.dispose();
          throw new Error('Invalid DoodleNet class list');
        }

        // Warm up with a 2-sample batch matching our multi-crop inference shape
        tf.tidy(() => {
          const dummy = tf.zeros([2, 28, 28, 1]);
          const out = loadedModel.predict(dummy) as TF.Tensor;
          if (out.shape[1] !== classNames.length) throw new Error('Model and class list do not match');
          out.dataSync();
        });

        this.model = loadedModel;
        this.classes = classNames;
        this.status = {
          state: 'ready',
          message: `Quick, Draw! DoodleNet ready (${classNames.length} classes)`,
          classCount: classNames.length,
        };
        onStatus?.(this.status);
        return this.status;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this.status = {
          state: 'error',
          message: msg,
        };
        onStatus?.(this.status);
        return this.status;
      } finally {
        this.loadingPromise = null;
      }
    })();

    return this.loadingPromise;
  }

  /**
   * Builds a single normalized 28x28 grayscale crop (ink = 1.0, background = 0.0)
   * matching DoodleNet's Quick, Draw! training input.
   * Uses core-ink alpha thresholding to exclude neon glow halos from the bounding box.
   */
  private renderCrop(
    source: HTMLCanvasElement,
    minX: number,
    minY: number,
    bw: number,
    bh: number,
    padRatio: number
  ): { data: Float32Array; inkCoverage: number } {
    const side = Math.max(bw, bh);
    const pad = Math.round(side * padRatio);
    const targetSide = side + pad * 2;

    const sqSize = 140;
    const sq = document.createElement('canvas');
    sq.width = sqSize;
    sq.height = sqSize;
    const sqCtx = sq.getContext('2d')!;
    sqCtx.fillStyle = '#000000';
    sqCtx.fillRect(0, 0, sqSize, sqSize);

    const scale = sqSize / targetSide;
    const drawW = bw * scale;
    const drawH = bh * scale;
    const offsetX = (sqSize - drawW) / 2;
    const offsetY = (sqSize - drawH) / 2;

    // Extract pure ink mask without neon glow artifacts
    const inkCanvas = document.createElement('canvas');
    inkCanvas.width = sqSize;
    inkCanvas.height = sqSize;
    const inkCtx = inkCanvas.getContext('2d')!;
    inkCtx.drawImage(source, minX, minY, bw, bh, offsetX, offsetY, drawW, drawH);

    // Strip faint glow halo pixels by hardening alpha before tinting white
    const maskImg = inkCtx.getImageData(0, 0, sqSize, sqSize);
    const md = maskImg.data;
    for (let i = 0; i < md.length; i += 4) {
      if (md[i + 3] > 110) {
        md[i] = 255;
        md[i + 1] = 255;
        md[i + 2] = 255;
        md[i + 3] = 255;
      } else {
        md[i + 3] = 0;
      }
    }
    inkCtx.putImageData(maskImg, 0, 0);

    // Adaptive stroke dilation so thin air-drawn lines survive 140->28 downsampling
    sqCtx.drawImage(inkCanvas, 0, 0);
    const offsets = [
      [-1, 0], [1, 0], [0, -1], [0, 1],
      [-2, 0], [2, 0], [0, -2], [0, 2],
    ];
    for (const [ox, oy] of offsets) {
      sqCtx.drawImage(inkCanvas, ox, oy);
    }

    // Downsample smoothly to 28x28
    const small = document.createElement('canvas');
    small.width = 28;
    small.height = 28;
    const smCtx = small.getContext('2d')!;
    smCtx.imageSmoothingEnabled = true;
    smCtx.imageSmoothingQuality = 'high';
    smCtx.drawImage(sq, 0, 0, 28, 28);

    const smData = smCtx.getImageData(0, 0, 28, 28).data;
    const floatInput = new Float32Array(28 * 28);
    let activePixels = 0;
    let maxVal = 0;

    for (let i = 0; i < 28 * 28; i++) {
      const v = smData[i * 4] / 255.0;
      floatInput[i] = v;
      if (v > maxVal) maxVal = v;
    }

    // Contrast normalization keeps faint strokes legible to the CNN
    const normFactor = maxVal > 0.25 ? 1 / maxVal : 1;
    for (let i = 0; i < 28 * 28; i++) {
      const nv = Math.min(1, floatInput[i] * normFactor);
      floatInput[i] = nv;
      if (nv > 0.12) activePixels++;
    }

    return { data: floatInput, inkCoverage: activePixels / (28 * 28) };
  }

  private getBoundingBox(source: HTMLCanvasElement): {
    empty: boolean;
    minX: number;
    minY: number;
    bw: number;
    bh: number;
  } {
    const sw = source.width;
    const sh = source.height;
    const sctx = source.getContext('2d');
    if (!sctx || sw === 0 || sh === 0) {
      return { empty: true, minX: 0, minY: 0, bw: 0, bh: 0 };
    }

    const img = sctx.getImageData(0, 0, sw, sh);
    const data = img.data;

    let minX = sw;
    let minY = sh;
    let maxX = -1;
    let maxY = -1;

    // Higher alpha threshold ignores faint neon shadowBlur halos
    for (let y = 0; y < sh; y += 2) {
      for (let x = 0; x < sw; x += 2) {
        const alpha = data[(y * sw + x) * 4 + 3];
        if (alpha > 110) {
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY || (maxX - minX < 14 && maxY - minY < 14)) {
      return { empty: true, minX: 0, minY: 0, bw: 0, bh: 0 };
    }

    return {
      empty: false,
      minX,
      minY,
      bw: Math.max(1, maxX - minX + 1),
      bh: Math.max(1, maxY - minY + 1),
    };
  }

  async classify(
    canvas: HTMLCanvasElement,
    topK = 3,
    mode: 'full' | 'preview' = 'full'
  ): Promise<{
    predictions: Prediction[];
    empty: boolean;
    diagnostics?: SketchDiagnostics;
  }> {
    if (!this.model || !this.runtime || this.status.state !== 'ready') {
      throw new Error('AI model is not loaded yet.');
    }

    const tf = this.runtime;

    // Prevent overlapping inference calls on CPU laptops
    if (mode === 'preview' && this.isInferring) {
      return { predictions: [], empty: true };
    }

    const box = this.getBoundingBox(canvas);
    if (box.empty) {
      return { predictions: [], empty: true };
    }

    this.isInferring = true;
    const t0 = performance.now();

    try {
      const tight = this.renderCrop(canvas, box.minX, box.minY, box.bw, box.bh, 0.14);

      let avgProbs: Float32Array;

      if (mode === 'full') {
        // 2-crop batched test-time augmentation (tight + relaxed padding)
        // Stabilizes predictions for slightly off-center or imperfect air sketches
        const wide = this.renderCrop(canvas, box.minX, box.minY, box.bw, box.bh, 0.25);
        const batch = new Float32Array(2 * 28 * 28);
        batch.set(tight.data, 0);
        batch.set(wide.data, 28 * 28);

        const output = tf.tidy(() => this.model!.predict(tf.tensor4d(batch, [2, 28, 28, 1])) as TF.Tensor);
        let raw: Float32Array;
        try { raw = (await output.data()) as Float32Array; } finally { output.dispose(); }

        const numClasses = this.classes.length;
        avgProbs = new Float32Array(numClasses);
        for (let i = 0; i < numClasses; i++) {
          // Slight weight toward the tight crop
          avgProbs[i] = raw[i] * 0.58 + raw[numClasses + i] * 0.42;
        }
      } else {
        // Single-crop fast preview for live hints while drawing
        const output = tf.tidy(() => this.model!.predict(tf.tensor4d(tight.data, [1, 28, 28, 1])) as TF.Tensor);
        try { avgProbs = (await output.data()) as Float32Array; } finally { output.dispose(); }
      }

      const inferenceMs = Math.round(performance.now() - t0);

      const indexed: Prediction[] = [];
      for (let i = 0; i < avgProbs.length && i < this.classes.length; i++) {
        indexed.push({
          label: this.classes[i],
          confidence: Number(avgProbs[i]),
        });
      }
      indexed.sort((a, b) => b.confidence - a.confidence);
      const top = indexed.slice(0, topK);

      const p1 = top[0]?.confidence ?? 0;
      const p2 = top[1]?.confidence ?? 0;
      const margin = p1 - p2;
      const maxDim = Math.max(box.bw, box.bh);

      const diagnostics: SketchDiagnostics = {
        inkCoverage: tight.inkCoverage,
        aspectRatio: Number((box.bw / Math.max(1, box.bh)).toFixed(2)),
        isTooSmall: maxDim < canvas.width * 0.14,
        isAmbiguous: p1 >= CONFIDENCE_THRESHOLD && margin < 0.08,
        confidenceMargin: Number(margin.toFixed(3)),
        inferenceMs,
      };

      return { predictions: top, empty: false, diagnostics };
    } finally {
      this.isInferring = false;
    }
  }
}

export const sketchClassifier = new SketchClassifier();
