import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, AlertTriangle, Play, User, RefreshCw, ArrowLeft } from 'lucide-react';
import type { GameMode, GameSettings, Language, ModelStatus } from '../types';
import { getT } from '../i18n/translations';
import { handTracker } from '../vision/handTracker';
import { classifyHandGesture } from '../vision/gestureEngine';
import { GestureGuide } from '../components/GestureGuide';

interface CameraSetupScreenProps {
  language: Language;
  mode: GameMode;
  settings: GameSettings;
  modelStatus: ModelStatus;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onStartGame: () => void;
  onBack: () => void;
}

export const CameraSetupScreen: React.FC<CameraSetupScreenProps> = ({
  language,
  mode,
  settings,
  modelStatus,
  onUpdateSettings,
  onStartGame,
  onBack,
}) => {
  const t = getT(language);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const generation = useRef(0);

  const [camState, setCamState] = useState<'idle' | 'starting' | 'ready' | 'error'>('idle');
  const [camError, setCamError] = useState('');
  const [handDetected, setHandDetected] = useState(false);
  const [gesture, setGesture] = useState<'NONE' | 'DRAW' | 'MOVE' | 'CLEAR' | 'SUBMIT' | 'PAUSE'>('NONE');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  const stopCamera = () => {
    generation.current++;
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  };

  const startCamera = async (deviceId?: string) => {
    stopCamera();
    const requestId = generation.current;
    const active = () => requestId === generation.current;
    setCamState('starting');
    setCamError('');

    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
          : { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      if (!active()) { stream.getTracks().forEach(tr => tr.stop()); return; }
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const list = await navigator.mediaDevices.enumerateDevices();
      if (!active()) return;
      setDevices(list.filter((d) => d.kind === 'videoinput'));

      await handTracker.init();
      if (!active()) return;
      setCamState('ready');

      const loop = () => {
        if (!active()) return;
        const video = videoRef.current;
        const overlay = overlayRef.current;
        if (video && overlay && handTracker.isReady()) {
          const ctx = overlay.getContext('2d');
          if (ctx) {
            if (overlay.width !== video.videoWidth || overlay.height !== video.videoHeight) {
              overlay.width = video.videoWidth || 640;
              overlay.height = video.videoHeight || 480;
            }
            const landmarks = handTracker.detect(video, performance.now());
            if (landmarks) {
              const g = classifyHandGesture(landmarks);
              handTracker.drawSkeleton(ctx, landmarks, overlay.width, overlay.height, true, g === 'DRAW', 0);
              setHandDetected(true);
              setGesture(g);
            } else {
              ctx.clearRect(0, 0, overlay.width, overlay.height);
              setHandDetected(false);
              setGesture('NONE');
            }
          }
        }
        rafRef.current = requestAnimationFrame(loop);
      };
      rafRef.current = requestAnimationFrame(loop);
    } catch (err) {
      if (!active()) return;
      stopCamera();
      setCamState('error');
      setCamError(err instanceof Error ? err.message : t.setup.camError);
    }
  };

  useEffect(() => {
    startCamera(settings.cameraId || undefined);
    return () => stopCamera();
  }, [settings.cameraId]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#f1f1f1] sm:text-3xl">
            {t.setup.title}
          </h1>
          <p className="mt-1 text-sm text-[#8d9ab2]">{t.setup.subtitle}</p>
        </div>
        <button onClick={onBack} className="btn-secondary">
          <ArrowLeft className={`h-4 w-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
          <span>{t.back}</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live Camera Calibration Preview */}
        <div className="lg:col-span-7">
          <div className="surface-raised overflow-hidden rounded-2xl p-3">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#070b14]">
              <video
                ref={videoRef}
                playsInline
                muted
                className="h-full w-full -scale-x-100 object-cover"
              />
              <canvas
                ref={overlayRef}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />

              <div className="absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-white/10 bg-[#0a1121]/85 px-3 py-1.5 font-mono text-[11px] font-medium backdrop-blur-sm">
                {camState === 'ready' ? (
                  handDetected ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">{t.setup.handDetected}</span>
                    </>
                  ) : (
                    <>
                      <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                      <span className="text-[#e2e8f0]">{t.setup.noHand}</span>
                    </>
                  )
                ) : camState === 'starting' ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#22d3ee]" />
                    <span>Starting camera…</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                    <span className="text-rose-300">{t.setup.camError}</span>
                  </>
                )}
              </div>

              {camState === 'error' && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0a1121]/92 p-6 text-center">
                  <Camera className="mb-3 h-10 w-10 text-rose-400" />
                  <p className="text-sm text-[#f1f1f1]">{camError || t.setup.camError}</p>
                  <p className="mt-1.5 text-xs text-[#8d9ab2]">{t.game.mouseFallback}</p>
                  <button onClick={() => startCamera()} className="btn-secondary mt-4">
                    <RefreshCw className="h-4 w-4" />
                    {t.setup.enableCam}
                  </button>
                </div>
              )}
            </div>

            <div className="mt-3">
              <GestureGuide language={language} activeGesture={gesture} holdProgress={0} compact />
            </div>
          </div>
        </div>

        {/* Calibration Sidebar */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          <div className="surface rounded-2xl p-5">
            <label className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
              <User className="h-3.5 w-3.5 text-[#8b73f5]" />
              {t.setup.player1Name}
            </label>
            <input
              type="text"
              maxLength={20}
              value={settings.playerName}
              onChange={(e) => onUpdateSettings({ playerName: e.target.value })}
              placeholder="Visitor"
              className="w-full rounded-xl border border-white/10 bg-[#070b14] px-3.5 py-2.5 text-sm font-semibold text-[#f1f1f1] outline-none transition focus:border-[#6a4fe3]"
            />

            {mode === 'battle' && (
              <div className="mt-4">
                <label className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
                  <User className="h-3.5 w-3.5 text-[#22d3ee]" />
                  {t.setup.player2Name}
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={settings.player2Name}
                  onChange={(e) => onUpdateSettings({ player2Name: e.target.value })}
                  placeholder="Player 2"
                  className="w-full rounded-xl border border-white/10 bg-[#070b14] px-3.5 py-2.5 text-sm font-semibold text-[#f1f1f1] outline-none transition focus:border-[#22d3ee]"
                />
              </div>
            )}

            {devices.length > 1 && (
              <div className="mt-4">
                <label className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
                  {t.settingsPage.camera}
                </label>
                <select
                  value={settings.cameraId}
                  onChange={(e) => onUpdateSettings({ cameraId: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-[#070b14] px-3 py-2.5 text-sm text-[#f1f1f1] outline-none focus:border-[#6a4fe3]"
                >
                  {devices.map((d, i) => (
                    <option key={d.deviceId || i} value={d.deviceId}>
                      {d.label || `Camera ${i + 1}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="surface rounded-2xl p-5">
            <div className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
              {t.setup.tipsTitle}
            </div>
            <ul className="space-y-2 text-xs leading-relaxed text-[#8d9ab2]">
              <li className="flex gap-2">
                <span className="font-mono text-[#6a4fe3]">01</span>
                <span>{t.setup.tip1}</span>
              </li>
              <li className="flex gap-2">
                <span className="font-mono text-[#6a4fe3]">02</span>
                <span>{t.setup.tip2}</span>
              </li>
              <li className="flex gap-2">
                <span className="font-mono text-[#6a4fe3]">03</span>
                <span>{t.setup.tip3}</span>
              </li>
            </ul>

            <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3 text-xs">
              <span className="text-[#7e8ca6]">Local AI Model</span>
              <span
                className={`font-mono font-semibold ${
                  modelStatus.state === 'ready'
                    ? 'text-emerald-400'
                    : modelStatus.state === 'loading'
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {modelStatus.state === 'ready'
                  ? `Ready · ${modelStatus.classCount} classes`
                  : modelStatus.state === 'loading'
                  ? 'Loading…'
                  : 'Unavailable'}
              </span>
            </div>
          </div>

          <button onClick={onStartGame} className="btn-primary w-full py-3.5 text-[15px]">
            <Play className="h-4 w-4 fill-current" />
            <span>{t.setup.launch}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
