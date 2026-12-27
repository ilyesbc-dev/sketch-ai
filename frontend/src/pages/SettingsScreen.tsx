import React, { useEffect, useState } from 'react';
import { Camera, Sliders, Palette, Volume2, Globe, Sparkles, ArrowLeft } from 'lucide-react';
import type { GameSettings, Language } from '../types';
import { getT } from '../i18n/translations';

interface SettingsScreenProps {
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onBack: () => void;
}

const COLORS = ['#22d3ee', '#6a4fe3', '#f1f1f1', '#f472b6', '#34d399', '#fbbf24'];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdate,
  onBack,
}) => {
  const t = getT(settings.language);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);

  useEffect(() => {
    navigator.mediaDevices
      ?.enumerateDevices()
      .then((list) => setDevices(list.filter((d) => d.kind === 'videoinput')))
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#f1f1f1] sm:text-3xl">
            {t.settingsPage.title}
          </h1>
          <p className="mt-1 text-xs text-[#8d9ab2]">Saved automatically in browser storage.</p>
        </div>
        <button onClick={onBack} className="btn-secondary">
          <ArrowLeft className={`h-4 w-4 ${settings.language === 'ar' ? 'rotate-180' : ''}`} />
          <span>{t.back}</span>
        </button>
      </div>

      <div className="surface-raised divide-y divide-white/[0.07] rounded-2xl">
        {/* Player Name */}
        <div className="p-5">
          <label className="mb-2 block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
            {t.settingsPage.playerName}
          </label>
          <input
            type="text"
            value={settings.playerName}
            maxLength={20}
            onChange={(e) => onUpdate({ playerName: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#070b14] px-3.5 py-2.5 text-sm font-medium text-[#f1f1f1] outline-none focus:border-[#6a4fe3]"
          />
        </div>

        {/* Camera */}
        <div className="p-5">
          <label className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
            <Camera className="h-3.5 w-3.5 text-[#22d3ee]" />
            {t.settingsPage.camera}
          </label>
          <select
            value={settings.cameraId}
            onChange={(e) => onUpdate({ cameraId: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#070b14] px-3 py-2.5 text-sm text-[#f1f1f1] outline-none focus:border-[#6a4fe3]"
          >
            <option value="">Default Webcam</option>
            {devices.map((d, i) => (
              <option key={d.deviceId || i} value={d.deviceId}>
                {d.label || `Camera ${i + 1}`}
              </option>
            ))}
          </select>
        </div>

        {/* Tracking Smoothness */}
        <div className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
              <Sliders className="h-3.5 w-3.5 text-[#8b73f5]" />
              {t.settingsPage.sensitivity}
            </label>
            <span className="font-mono text-xs font-semibold text-[#f1f1f1] tabular-nums">
              {Math.round(settings.sensitivity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0.2}
            max={0.9}
            step={0.05}
            value={settings.sensitivity}
            onChange={(e) => onUpdate({ sensitivity: Number(e.target.value) })}
            className="w-full accent-[#6a4fe3]"
          />
        </div>

        {/* Brush Color & Thickness */}
        <div className="grid gap-6 p-5 sm:grid-cols-2">
          <div>
            <label className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
              <Palette className="h-3.5 w-3.5 text-[#22d3ee]" />
              {t.settingsPage.color}
            </label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => onUpdate({ brushColor: c })}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    settings.brushColor === c ? 'scale-110 border-white' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <label className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
                {t.settingsPage.thickness}
              </label>
              <span className="font-mono text-xs font-semibold text-[#f1f1f1] tabular-nums">
                {settings.brushSize}px
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={24}
              value={settings.brushSize}
              onChange={(e) => onUpdate({ brushSize: Number(e.target.value) })}
              className="w-full accent-[#6a4fe3]"
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="grid gap-3 p-5 sm:grid-cols-2">
          <button
            onClick={() => onUpdate({ neonGlow: !settings.neonGlow })}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
              settings.neonGlow
                ? 'border-[#6a4fe3]/60 bg-[#6a4fe3]/12 text-[#f1f1f1]'
                : 'border-white/[0.08] bg-[#070b14] text-[#8d9ab2]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#8b73f5]" />
              {t.settingsPage.neon}
            </span>
            <span className="font-mono text-xs font-bold">{settings.neonGlow ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
            className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
              settings.soundEnabled
                ? 'border-[#22d3ee]/50 bg-[#22d3ee]/10 text-[#f1f1f1]'
                : 'border-white/[0.08] bg-[#070b14] text-[#8d9ab2]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-[#22d3ee]" />
              {t.settingsPage.sound}
            </span>
            <span className="font-mono text-xs font-bold">{settings.soundEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Language */}
        <div className="p-5">
          <label className="mb-2.5 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
            <Globe className="h-3.5 w-3.5 text-[#8b73f5]" />
            {t.settingsPage.language}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 'en', label: 'English' },
              { id: 'fr', label: 'Français' },
              { id: 'ar', label: 'العربية' },
            ] as { id: Language; label: string }[]).map((l) => (
              <button
                key={l.id}
                onClick={() => onUpdate({ language: l.id })}
                className={`rounded-xl border py-2.5 text-sm font-semibold transition-colors ${
                  settings.language === l.id
                    ? 'border-[#6a4fe3] bg-[#6a4fe3] text-white'
                    : 'border-white/[0.08] bg-[#070b14] text-[#93a0b8] hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
