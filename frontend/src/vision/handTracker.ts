import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HAND_CONNECTIONS, type NormalizedLandmark } from './gestureEngine';

const LOCAL_WASM = '/wasm';
const LOCAL_MODEL = '/models/hand_landmarker.task';

export class HandTracker {
  private landmarker: HandLandmarker | null = null;
  private loadingPromise: Promise<void> | null = null;
  private ready = false;
  private lastVideoTime = -1;

  isReady(): boolean {
    return this.ready && this.landmarker !== null;
  }

  async init(): Promise<void> {
    if (this.ready && this.landmarker) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      // Keep webcam processing local; bundled assets are required.
      const vision = await FilesetResolver.forVisionTasks(LOCAL_WASM);
      const modelPath = LOCAL_MODEL;

      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: modelPath,
          delegate: 'CPU', // Optimized for ordinary Windows laptops without dedicated GPU
        },
        runningMode: 'VIDEO',
        numHands: 1,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      this.ready = true;
    })().finally(() => {
      this.loadingPromise = null;
    });

    return this.loadingPromise;
  }

  detect(video: HTMLVideoElement, timestampMs: number): NormalizedLandmark[] | null {
    if (!this.landmarker || !this.ready) return null;
    if (video.readyState < 2 || video.currentTime === this.lastVideoTime) return null;
    this.lastVideoTime = video.currentTime;

    const result = this.landmarker.detectForVideo(video, timestampMs);
    if (!result.landmarks || result.landmarks.length === 0) {
      return null;
    }
    return result.landmarks[0];
  }

  drawSkeleton(
    ctx: CanvasRenderingContext2D,
    landmarks: NormalizedLandmark[],
    width: number,
    height: number,
    mirrored: boolean,
    isDrawing: boolean,
    holdProgress: number
  ) {
    ctx.clearRect(0, 0, width, height);

    const mapX = (x: number) => (mirrored ? (1 - x) * width : x * width);
    const mapY = (y: number) => y * height;

    // Connecting bones
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isDrawing ? 'rgba(34, 211, 238, 0.78)' : 'rgba(106, 79, 227, 0.75)';
    ctx.beginPath();
    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.moveTo(mapX(landmarks[a].x), mapY(landmarks[a].y));
      ctx.lineTo(mapX(landmarks[b].x), mapY(landmarks[b].y));
    }
    ctx.stroke();

    // Landmark joints
    for (let i = 0; i < landmarks.length; i++) {
      const px = mapX(landmarks[i].x);
      const py = mapY(landmarks[i].y);
      ctx.beginPath();
      ctx.arc(px, py, i === 8 ? 8 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = i === 8 ? (isDrawing ? '#22d3ee' : '#6a4fe3') : '#f1f1f1';
      ctx.fill();
    }

    // Glowing index fingertip cursor ring
    const tipX = mapX(landmarks[8].x);
    const tipY = mapY(landmarks[8].y);
    ctx.beginPath();
    ctx.arc(tipX, tipY, isDrawing ? 15 : 12, 0, Math.PI * 2);
    ctx.strokeStyle = isDrawing ? '#22d3ee' : '#8b73f5';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = isDrawing ? '#22d3ee' : '#6a4fe3';
    ctx.shadowBlur = 14;
    ctx.stroke();

    // Hold gesture radial progress ring around palm center
    if (holdProgress > 0.02) {
      const cx = mapX(landmarks[9].x);
      const cy = mapY(landmarks[9].y);
      ctx.beginPath();
      ctx.arc(cx, cy, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdProgress);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 16;
      ctx.stroke();
    }
    ctx.restore();
  }

  dispose() {
    this.landmarker?.close();
    this.landmarker = null;
    this.ready = false;
  }
}

export const handTracker = new HandTracker();
