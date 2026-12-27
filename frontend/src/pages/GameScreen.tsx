import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Eraser,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Send,
  Sparkles,
  Trash2,
  Timer,
  Trophy,
  Camera,
  Hand,
  SkipForward,
} from 'lucide-react';
import type {
  ChallengeCategory,
  ChallengeItem,
  GameMode,
  GameSettings,
  GestureType,
  Language,
  ModelStatus,
  Prediction,
  RoundResult,
} from '../types';
import { getT } from '../i18n/translations';
import { calculateScore } from '../game/challenges';
import { handTracker } from '../vision/handTracker';
import {
  classifyHandGesture,
  CoordinateSmoother,
  GestureDebouncer,
} from '../vision/gestureEngine';
import { CONFIDENCE_THRESHOLD, sketchClassifier } from '../recognition/sketchClassifier';
import { GestureGuide } from '../components/GestureGuide';
import { sfx } from '../services/sound';

const BRUSH_COLORS = [
  '#22d3ee',
  '#8b73f5',
  '#f1f1f1',
  '#f472b6',
  '#34d399',
  '#fbbf24',
];

const ROUND_SECONDS = 30;
const CANVAS_W = 800;
const CANVAS_H = 600;

function formatLabel(raw: string): string {
  return raw.replace(/_/g, ' ');
}

interface GameScreenProps {
  language: Language;
  mode: GameMode;
  challenge: ChallengeItem | null;
  category: ChallengeCategory | 'all';
  onChangeCategory: (c: ChallengeCategory | 'all') => void;
  totalScore: number;
  settings: GameSettings;
  modelStatus: ModelStatus;
  playerLabel: string;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onRoundComplete: (result: RoundResult) => void;
  onNewChallenge: () => void;
  onExit: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  language,
  mode,
  challenge,
  category,
  onChangeCategory,
  totalScore,
  settings,
  modelStatus,
  playerLabel,
  onUpdateSettings,
  onRoundComplete,
  onNewChallenge,
  onExit,
}) => {
  const t = getT(language);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);

  // Refs for zero-re-render camera loop
  const smootherRef = useRef(new CoordinateSmoother());
  const debouncerRef = useRef(new GestureDebouncer());
  const lastDrawPtRef = useRef<{ x: number; y: number } | null>(null);
  const mouseDownRef = useRef(false);
  const pausedRef = useRef(false);
  const submittingRef = useRef(false);
  const startedAtRef = useRef(performance.now());
  const settingsRef = useRef(settings);
  const eraserRef = useRef(false);
  const uiThrottleRef = useRef(0);
  const strokeDirtyRef = useRef(false);

  const undoStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);

  const [paused, setPaused] = useState(false);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [analyzing, setAnalyzing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [handDetected, setHandDetected] = useState(false);
  const [activeGesture, setActiveGesture] = useState<GestureType>('NONE');
  const [holdProgress, setHoldProgress] = useState(0);
  const [camActive, setCamActive] = useState(false);
  const [brushColor, setBrushColor] = useState(settings.brushColor);
  const [brushSize, setBrushSize] = useState(settings.brushSize);
  const [neonGlow, setNeonGlow] = useState(settings.neonGlow);
  const [eraser, setEraser] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [liveGuess, setLiveGuess] = useState<Prediction | null>(null);

  const brushColorRef = useRef(brushColor);
  const brushSizeRef = useRef(brushSize);
  const neonGlowRef = useRef(neonGlow);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { brushColorRef.current = brushColor; }, [brushColor]);
  useEffect(() => { brushSizeRef.current = brushSize; }, [brushSize]);
  useEffect(() => { neonGlowRef.current = neonGlow; }, [neonGlow]);
  useEffect(() => { eraserRef.current = eraser; }, [eraser]);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2000);
  }, []);

  const pushSnapshot = useCallback(() => {
    const c = drawCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    undoStackRef.current.push(ctx.getImageData(0, 0, c.width, c.height));
    if (undoStackRef.current.length > 25) undoStackRef.current.shift();
    redoStackRef.current = [];
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(false);
  }, []);

  const clearCanvas = useCallback((playSound = true) => {
    const c = drawCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    pushSnapshot();
    ctx.clearRect(0, 0, c.width, c.height);
    lastDrawPtRef.current = null;
    strokeDirtyRef.current = false;
    setLiveGuess(null);
    if (playSound) sfx.clear(settingsRef.current.soundEnabled);
  }, [pushSnapshot]);

  const handleUndo = useCallback(() => {
    const c = drawCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || undoStackRef.current.length === 0) return;
    redoStackRef.current.push(ctx.getImageData(0, 0, c.width, c.height));
    const prev = undoStackRef.current.pop()!;
    ctx.putImageData(prev, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
    strokeDirtyRef.current = true;
    sfx.click(settingsRef.current.soundEnabled);
  }, []);

  const handleRedo = useCallback(() => {
    const c = drawCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx || redoStackRef.current.length === 0) return;
    undoStackRef.current.push(ctx.getImageData(0, 0, c.width, c.height));
    const next = redoStackRef.current.pop()!;
    ctx.putImageData(next, 0, 0);
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
    strokeDirtyRef.current = true;
    sfx.click(settingsRef.current.soundEnabled);
  }, []);

  const drawSegment = useCallback((x: number, y: number) => {
    const c = drawCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (!c || !ctx) return;

    const prev = lastDrawPtRef.current;
    if (!prev) {
      lastDrawPtRef.current = { x, y };
      return;
    }

    if (Math.hypot(x - prev.x, y - prev.y) > 130) {
      lastDrawPtRef.current = { x, y };
      return;
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (eraserRef.current) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSizeRef.current * 2.4;
      ctx.shadowBlur = 0;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = brushColorRef.current;
      ctx.lineWidth = brushSizeRef.current;
      if (neonGlowRef.current) {
        ctx.shadowColor = brushColorRef.current;
        ctx.shadowBlur = 10;
      } else {
        ctx.shadowBlur = 0;
      }
    }

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();

    lastDrawPtRef.current = { x, y };
    strokeDirtyRef.current = true;
  }, []);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    const c = drawCanvasRef.current;
    if (!c) return;

    if (modelStatus.state !== 'ready') {
      showToast(t.game.modelOffline);
      return;
    }

    submittingRef.current = true;
    setAnalyzing(true);
    sfx.submit(settingsRef.current.soundEnabled);

    try {
      const { predictions, empty, diagnostics } = await sketchClassifier.classify(c, 3, 'full');
      if (empty) {
        showToast(t.game.emptyCanvas);
        setAnalyzing(false);
        submittingRef.current = false;
        return;
      }

      const thumb = document.createElement('canvas');
      thumb.width = c.width;
      thumb.height = c.height;
      const tCtx = thumb.getContext('2d');
      if (tCtx) {
        tCtx.fillStyle = '#070b14';
        tCtx.fillRect(0, 0, thumb.width, thumb.height);
        tCtx.drawImage(c, 0, 0);
      }
      const imageDataUrl = thumb.toDataURL('image/png');

      const timeUsedSec =
        mode === 'free'
          ? Math.max(0.5, (performance.now() - startedAtRef.current) / 1000)
          : Math.min(ROUND_SECONDS, Math.max(0.5, (performance.now() - startedAtRef.current) / 1000));

      const topConf = predictions[0]?.confidence ?? 0;
      const recognizedConfident = topConf >= CONFIDENCE_THRESHOLD;

      let matched = false;
      let matchRank = -1;
      if (challenge && mode !== 'free') {
        matchRank = predictions.findIndex(
          (p) => p.label.toLowerCase() === challenge.id.toLowerCase() && p.confidence >= 0.06
        );
        matched = matchRank !== -1;
      } else {
        matched = recognizedConfident;
        matchRank = 0;
      }

      const pointsEarned =
        mode === 'free'
          ? 0
          : calculateScore(matched, matchRank >= 0 ? predictions[matchRank].confidence : 0, timeUsedSec, ROUND_SECONDS, matchRank);

      if (matched) sfx.success(settingsRef.current.soundEnabled);
      else sfx.fail(settingsRef.current.soundEnabled);

      onRoundComplete({
        mode,
        challenge,
        imageDataUrl,
        predictions,
        matched,
        recognizedConfident,
        timeUsedSec: Number(timeUsedSec.toFixed(1)),
        pointsEarned,
        playerLabel,
        diagnostics,
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Classification failed');
    } finally {
      setAnalyzing(false);
      submittingRef.current = false;
    }
  }, [challenge, mode, modelStatus.state, onRoundComplete, playerLabel, showToast, t.game.emptyCanvas, t.game.modelOffline]);

  // Reset canvas when challenge changes
  useEffect(() => {
    const c = drawCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    setTimeLeft(ROUND_SECONDS);
    setPaused(false);
    setLiveGuess(null);
    strokeDirtyRef.current = false;
    startedAtRef.current = performance.now();
    lastDrawPtRef.current = null;
    smootherRef.current.reset();
    debouncerRef.current.reset();
  }, [challenge?.id, playerLabel, mode]);

  // Throttled live AI preview (runs ONLY when canvas has new strokes!)
  useEffect(() => {
    if (modelStatus.state !== 'ready' || paused || analyzing) return;
    const id = window.setInterval(async () => {
      if (!strokeDirtyRef.current || submittingRef.current || !drawCanvasRef.current) return;
      strokeDirtyRef.current = false;
      try {
        const res = await sketchClassifier.classify(drawCanvasRef.current, 1, 'preview');
        if (!res.empty && res.predictions[0] && res.predictions[0].confidence >= 0.14) {
          setLiveGuess(res.predictions[0]);
        }
      } catch {
        // silent preview failure
      }
    }, 1350);
    return () => window.clearInterval(id);
  }, [modelStatus.state, paused, analyzing]);

  // Countdown timer for Classic & Battle modes
  useEffect(() => {
    if (mode === 'free' || paused || analyzing) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          handleSubmit();
          return 0;
        }
        if (prev <= 6) sfx.tick(settingsRef.current.soundEnabled);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, paused, analyzing, handleSubmit]);

  const submitRef = useRef(handleSubmit);
  submitRef.current = handleSubmit;

  // Webcam & MediaPipe loop
  useEffect(() => {
    let active = true;

    const start = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: settings.cameraId
            ? { deviceId: { exact: settings.cameraId }, width: { ideal: 640 }, height: { ideal: 480 } }
            : { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        await handTracker.init();
        if (!active) return;
        setCamActive(true);

        const loop = () => {
          if (!active) return;
          const video = videoRef.current;
          const overlay = overlayCanvasRef.current;
          const oCtx = overlay?.getContext('2d');

          if (video && overlay && oCtx && handTracker.isReady()) {
            const now = performance.now();
            const landmarks = handTracker.detect(video, now);

            if (landmarks) {
              const rawGesture = classifyHandGesture(landmarks);
              const { gesture, holdProgress: hp, triggered } = debouncerRef.current.update(rawGesture, now);

              handTracker.drawSkeleton(
                oCtx,
                landmarks,
                overlay.width,
                overlay.height,
                true,
                gesture === 'DRAW' && !pausedRef.current,
                hp
              );

              const tip = landmarks[8];
              const mapped = smootherRef.current.smooth(
                { x: (1 - tip.x) * CANVAS_W, y: tip.y * CANVAS_H },
                settingsRef.current.sensitivity
              );

              if (!pausedRef.current && !submittingRef.current) {
                if (gesture === 'DRAW') {
                  drawSegment(mapped.x, mapped.y);
                } else {
                  lastDrawPtRef.current = null;
                }
              }

              if (triggered === 'CLEAR' && !pausedRef.current) {
                clearCanvas(true);
                showToast('Canvas cleared');
              } else if (triggered === 'SUBMIT' && !pausedRef.current) {
                submitRef.current();
              } else if (triggered === 'PAUSE') {
                setPaused((p) => !p);
                sfx.gestureLock(settingsRef.current.soundEnabled);
              }

              if (now - uiThrottleRef.current > 80) {
                uiThrottleRef.current = now;
                setHandDetected(true);
                setActiveGesture(gesture);
                setHoldProgress(hp);
              }
            } else {
              oCtx.clearRect(0, 0, overlay.width, overlay.height);
              lastDrawPtRef.current = null;
              smootherRef.current.reset();
              if (performance.now() - uiThrottleRef.current > 120) {
                uiThrottleRef.current = performance.now();
                setHandDetected(false);
                setActiveGesture('NONE');
                setHoldProgress(0);
              }
            }
          }

          rafRef.current = requestAnimationFrame(loop);
        };
        rafRef.current = requestAnimationFrame(loop);
      } catch {
        if (!active) return;
        streamRef.current?.getTracks().forEach(tr => tr.stop());
        streamRef.current = null;
        setCamActive(false);
      }
    };

    start();
    return () => {
      active = false;
      cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
  }, [settings.cameraId, drawSegment, clearCanvas, showToast]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (paused || analyzing) return;
    pushSnapshot();
    mouseDownRef.current = true;
    const pt = getPointerPos(e);
    lastDrawPtRef.current = pt;
    drawSegment(pt.x + 0.1, pt.y + 0.1);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!mouseDownRef.current || paused || analyzing) return;
    drawSegment(getPointerPos(e).x, getPointerPos(e).y);
  };

  const onPointerUp = () => {
    mouseDownRef.current = false;
    lastDrawPtRef.current = null;
  };

  const categories: (ChallengeCategory | 'all')[] = [
    'all', 'animals', 'food', 'vehicles', 'technology', 'objects', 'nature',
  ];

  const timePct = Math.max(0, (timeLeft / ROUND_SECONDS) * 100);

  return (
    <div className="mx-auto max-w-6xl px-3 pb-10 pt-5 sm:px-6">
      {/* Clean Top HUD */}
      <div className="mb-3 grid grid-cols-1 gap-2.5 lg:grid-cols-12">
        <div className="surface flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 lg:col-span-8">
          <div className="flex items-center gap-3">
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#93a0b8]">
              {playerLabel.toUpperCase()}
            </span>
            {mode === 'free' ? (
              <div className="flex items-center gap-2 font-display text-base font-bold text-[#f1f1f1]">
                <Sparkles className="h-4 w-4 text-[#22d3ee]" />
                {t.game.freeCanvas}
              </div>
            ) : challenge ? (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#7e8ca6]">
                  {t.game.drawThis}
                </span>
                <span className="text-xl leading-none">{challenge.emoji}</span>
                <span className="font-display text-xl font-bold tracking-tight text-[#f1f1f1]">
                  {challenge.labels[language]}
                </span>
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {mode === 'classic' && (
              <button
                onClick={onNewChallenge}
                className="flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#070b14] px-2.5 text-xs font-medium text-[#93a0b8] transition-colors hover:border-white/20 hover:text-white"
              >
                <SkipForward className="h-3.5 w-3.5" />
                <span>Skip</span>
              </button>
            )}
            <button
              onClick={() => setPaused((p) => !p)}
              title="Pause / Resume"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#070b14] text-[#e2e8f0] transition-colors hover:border-white/20"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 lg:col-span-4">
          {mode !== 'free' ? (
            <div className="surface relative overflow-hidden rounded-2xl px-4 py-2.5">
              <div
                className={`absolute inset-x-0 bottom-0 h-0.5 transition-all duration-700 ${
                  timeLeft <= 6 ? 'bg-rose-400' : 'bg-[#6a4fe3]'
                }`}
                style={{ width: `${timePct}%` }}
              />
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#7e8ca6]">
                  <Timer className="h-3.5 w-3.5" />
                  {t.game.timeLeft}
                </span>
                <span
                  className={`font-mono text-xl font-bold tabular-nums ${
                    timeLeft <= 6 ? 'text-rose-400' : 'text-[#f1f1f1]'
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>
            </div>
          ) : (
            <div className="surface flex items-center justify-between rounded-2xl px-4 py-2.5">
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#7e8ca6]">
                <Hand className="h-3.5 w-3.5" />
                HAND
              </span>
              <span
                className={`font-mono text-xs font-semibold ${
                  handDetected ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {handDetected ? activeGesture : 'IDLE'}
              </span>
            </div>
          )}

          <div className="surface flex items-center justify-between rounded-2xl px-4 py-2.5">
            <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#7e8ca6]">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              {t.game.score}
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-[#f1f1f1]">
              {totalScore}
            </span>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      {mode === 'classic' && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => onChangeCategory(cat)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                category === cat
                  ? 'bg-[#6a4fe3] text-white'
                  : 'border border-white/[0.07] bg-[#0f1629] text-[#8d9ab2] hover:text-white'
              }`}
            >
              {t.categories[cat]}
            </button>
          ))}
        </div>
      )}

      {/* Hero Drawing Canvas Frame */}
      <div className="surface-raised overflow-hidden rounded-2xl p-2 sm:p-2.5">
        <div className="relative mx-auto aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#070b14]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="absolute inset-0 h-full w-full -scale-x-100 object-cover opacity-30"
          />

          <div className="cyber-grid pointer-events-none absolute inset-0 opacity-60" />

          <canvas
            ref={overlayCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          <canvas
            ref={drawCanvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            className="relative z-10 h-full w-full cursor-crosshair touch-none"
          />

          {/* Top-left tracking status pill */}
          <div className="pointer-events-none absolute left-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-white/10 bg-[#0a1121]/88 px-2.5 py-1 font-mono text-[11px] backdrop-blur-sm">
            <Camera className="h-3 w-3 text-[#93a0b8]" />
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                camActive
                  ? handDetected
                    ? 'bg-emerald-400'
                    : 'animate-pulse bg-amber-400'
                  : 'bg-rose-400'
              }`}
            />
            <span className="text-[#cbd5e1]">
              {!camActive
                ? 'Mouse / Touch'
                : handDetected
                ? activeGesture
                : t.setup.noHand}
            </span>
          </div>

          {/* Live AI preview pill (bottom-left, quiet & genuine) */}
          <AnimatePresence>
            {liveGuess && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-lg border border-[#22d3ee]/30 bg-[#0a1121]/90 px-3 py-1.5 font-mono text-[11px] backdrop-blur-sm"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#22d3ee]" />
                <span className="text-[#93a0b8]">AI sees:</span>
                <span className="font-semibold text-[#f1f1f1]">{formatLabel(liveGuess.label)}</span>
                <span className="tabular-nums text-[#22d3ee]">
                  {Math.round(liveGuess.confidence * 100)}%
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Toast */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="pointer-events-none absolute right-3 top-3 z-30 rounded-lg border border-white/15 bg-[#0a1121]/95 px-3.5 py-1.5 text-xs font-medium text-[#f1f1f1]"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>

          {paused && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0a1121]/85 backdrop-blur-sm">
              <div className="font-display text-3xl font-bold tracking-tight text-[#f1f1f1]">
                {t.game.paused}
              </div>
              <button onClick={() => setPaused(false)} className="btn-primary mt-5">
                <Play className="h-4 w-4 fill-current" />
                {t.game.resume}
              </button>
            </div>
          )}

          {analyzing && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0a1121]/88 backdrop-blur-sm">
              <div className="h-10 w-10 animate-spin rounded-full border-2 border-white/15 border-t-[#22d3ee]" />
              <div className="mt-3 font-mono text-xs uppercase tracking-wider text-[#cbd5e1]">
                {t.game.analyzing}
              </div>
            </div>
          )}
        </div>

        {/* Clean Bottom Toolbar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 px-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#070b14] p-1">
              {BRUSH_COLORS.map((col) => (
                <button
                  key={col}
                  onClick={() => {
                    setBrushColor(col);
                    setEraser(false);
                    onUpdateSettings({ brushColor: col });
                  }}
                  className={`h-5 w-5 rounded-full border-2 transition-transform ${
                    brushColor === col && !eraser
                      ? 'scale-110 border-white'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>

            <button
              onClick={() => setEraser((v) => !v)}
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                eraser
                  ? 'border-[#22d3ee]/60 bg-[#22d3ee]/15 text-[#22d3ee]'
                  : 'border-white/[0.08] bg-[#070b14] text-[#93a0b8] hover:text-white'
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.game.eraserBtn}</span>
            </button>

            <button
              onClick={() => setNeonGlow((v) => !v)}
              className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                neonGlow
                  ? 'border-[#6a4fe3]/60 bg-[#6a4fe3]/15 text-[#f1f1f1]'
                  : 'border-white/[0.08] bg-[#070b14] text-[#93a0b8]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.game.neonBtn}</span>
            </button>

            <div className="hidden h-8 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#070b14] px-2.5 sm:flex">
              <span className="text-[11px] text-[#7e8ca6]">{t.game.brushSize}</span>
              <input
                type="range"
                min={6}
                max={26}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-16 accent-[#6a4fe3]"
              />
            </div>

            <button
              onClick={handleUndo}
              disabled={!canUndo}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#070b14] text-[#e2e8f0] disabled:opacity-30"
              title={t.game.undoBtn}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={!canRedo}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#070b14] text-[#e2e8f0] disabled:opacity-30"
              title={t.game.redoBtn}
            >
              <RotateCw className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => clearCanvas(true)}
              className="flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-2.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.game.clearBtn}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={onExit} className="btn-secondary px-3.5 py-2 text-xs">
              {t.back}
            </button>
            <button
              onClick={handleSubmit}
              disabled={analyzing}
              className="btn-primary px-5 py-2 text-xs"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{t.game.submitBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quiet Gesture Dock */}
      <div className="mt-3">
        <GestureGuide
          language={language}
          activeGesture={activeGesture}
          holdProgress={holdProgress}
        />
      </div>
    </div>
  );
};
