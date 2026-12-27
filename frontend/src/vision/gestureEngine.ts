import type { GestureType } from '../types';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export class CoordinateSmoother {
  private last: Point2D | null = null;

  smooth(raw: Point2D, alpha: number): Point2D {
    const a = Math.min(0.95, Math.max(0.15, alpha));
    if (!this.last) {
      this.last = { x: raw.x, y: raw.y };
      return this.last;
    }
    this.last = {
      x: this.last.x + (raw.x - this.last.x) * a,
      y: this.last.y + (raw.y - this.last.y) * a,
    };
    return this.last;
  }

  reset() {
    this.last = null;
  }
}

function dist(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/**
 * Classifies one hand's 21 MediaPipe landmarks into our 5 exhibition gestures.
 * Uses wrist-to-MCP scale normalization so it works reliably at 1–2m distance.
 */
export function classifyHandGesture(landmarks: NormalizedLandmark[]): GestureType {
  if (!landmarks || landmarks.length < 21) return 'NONE';

  const wrist = landmarks[0];
  const thumbCmc = landmarks[1];
  const thumbMcp = landmarks[2];
  const thumbIp = landmarks[3];
  const thumbTip = landmarks[4];

  const indexMcp = landmarks[5];
  const indexPip = landmarks[6];
  const indexTip = landmarks[8];

  const middleMcp = landmarks[9];
  const middlePip = landmarks[10];
  const middleTip = landmarks[12];

  const ringMcp = landmarks[13];
  const ringPip = landmarks[14];
  const ringTip = landmarks[16];

  const pinkyMcp = landmarks[17];
  const pinkyPip = landmarks[18];
  const pinkyTip = landmarks[20];

  const scale = dist(wrist, middleMcp) || 0.001;

  // Finger extension check: tip is farther from wrist than PIP joint
  const isExtended = (tip: NormalizedLandmark, pip: NormalizedLandmark, mcp: NormalizedLandmark) => {
    const tipDist = dist(wrist, tip);
    const pipDist = dist(wrist, pip);
    const mcpDist = dist(wrist, mcp);
    return tipDist > pipDist * 1.12 && tipDist > mcpDist * 1.25;
  };

  const isCurled = (tip: NormalizedLandmark, pip: NormalizedLandmark) => {
    return dist(wrist, tip) < dist(wrist, pip) * 1.06;
  };

  const indexUp = isExtended(indexTip, indexPip, indexMcp);
  const middleUp = isExtended(middleTip, middlePip, middleMcp);
  const ringUp = isExtended(ringTip, ringPip, ringMcp);
  const pinkyUp = isExtended(pinkyTip, pinkyPip, pinkyMcp);

  const indexCurled = isCurled(indexTip, indexPip);
  const middleCurled = isCurled(middleTip, middlePip);
  const ringCurled = isCurled(ringTip, ringPip);
  const pinkyCurled = isCurled(pinkyTip, pinkyPip);

  // Thumb extended away from palm
  const thumbOut = dist(thumbTip, indexMcp) > scale * 0.65 && dist(thumbTip, thumbCmc) > scale * 0.72;
  // Thumb pointing strongly upward (lower y in image coordinates)
  const thumbPointingUp =
    thumbTip.y < thumbIp.y - scale * 0.12 &&
    thumbIp.y < thumbMcp.y &&
    thumbTip.y < indexMcp.y - scale * 0.2;

  // 1. THUMBS UP -> Submit for AI recognition
  if (thumbPointingUp && indexCurled && middleCurled && ringCurled && pinkyCurled) {
    return 'SUBMIT';
  }

  // 2. CLOSED FIST -> Clear canvas (requires deliberate hold)
  if (!indexUp && !middleUp && !ringUp && !pinkyUp && !thumbPointingUp &&
      indexCurled && middleCurled && ringCurled && pinkyCurled) {
    return 'CLEAR';
  }

  // 3. OPEN PALM -> Pause / Resume
  if (indexUp && middleUp && ringUp && pinkyUp && thumbOut) {
    return 'PAUSE';
  }

  // 4. TWO FINGERS UP -> Move cursor without drawing
  if (indexUp && middleUp && !ringUp && !pinkyUp) {
    return 'MOVE';
  }

  // 5. INDEX FINGER UP -> Draw
  if (indexUp && !middleUp && !ringUp && !pinkyUp) {
    return 'DRAW';
  }

  return 'NONE';
}

/**
 * Requires deliberate hold duration for destructive or state-changing gestures
 * (CLEAR, SUBMIT, PAUSE) while letting DRAW and MOVE respond instantaneously.
 */
export class GestureDebouncer {
  private holdGesture: GestureType = 'NONE';
  private holdStart = 0;
  private lastTriggeredAt = 0;

  private readonly holdMs: Record<GestureType, number> = {
    NONE: 0,
    DRAW: 0,
    MOVE: 0,
    CLEAR: 950,
    SUBMIT: 800,
    PAUSE: 850,
  };

  private readonly cooldownMs = 1300;

  update(raw: GestureType, now = performance.now()): {
    gesture: GestureType;
    holdProgress: number;
    triggered: GestureType | null;
  } {
    if (raw === 'CLEAR' || raw === 'SUBMIT' || raw === 'PAUSE') {
      if (now - this.lastTriggeredAt < this.cooldownMs) {
        return { gesture: raw, holdProgress: 0, triggered: null };
      }
      if (this.holdGesture !== raw) {
        this.holdGesture = raw;
        this.holdStart = now;
        return { gesture: raw, holdProgress: 0, triggered: null };
      }
      const elapsed = now - this.holdStart;
      const needed = this.holdMs[raw];
      const progress = Math.min(1, elapsed / needed);
      if (progress >= 1) {
        this.lastTriggeredAt = now;
        this.holdGesture = 'NONE';
        this.holdStart = 0;
        return { gesture: raw, holdProgress: 1, triggered: raw };
      }
      return { gesture: raw, holdProgress: progress, triggered: null };
    }

    this.holdGesture = 'NONE';
    this.holdStart = 0;
    return { gesture: raw, holdProgress: 0, triggered: null };
  }

  reset() {
    this.holdGesture = 'NONE';
    this.holdStart = 0;
  }
}

export const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];
