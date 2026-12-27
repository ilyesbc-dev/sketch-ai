import React from 'react';
import { Trophy, Settings, Home, Volume2, VolumeX } from 'lucide-react';
import type { Language, ModelStatus, Screen } from '../types';
import { getT } from '../i18n/translations';

interface NavbarProps {
  screen: Screen;
  language: Language;
  soundEnabled: boolean;
  modelStatus: ModelStatus;
  onNavigate: (s: Screen) => void;
  onLanguageChange: (lang: Language) => void;
  onToggleSound: () => void;
}

const LANGS: { code: Language; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'ar', label: 'AR' },
];

export const Navbar: React.FC<NavbarProps> = ({
  screen,
  language,
  soundEnabled,
  modelStatus,
  onNavigate,
  onLanguageChange,
  onToggleSound,
}) => {
  const t = getT(language);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.07] bg-[#0a1121]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand mark */}
        <button
          onClick={() => onNavigate('welcome')}
          className="group flex items-center gap-3 text-start transition-opacity hover:opacity-85"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#6a4fe3] p-1.5">
            <img
              src="/club-logo.png"
              alt="Skikda I-Tech Club"
              className="club-logo-white h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <div className="font-display text-sm font-bold tracking-tight text-[#f1f1f1]">
              {t.brand}
            </div>
            <div className="text-[11px] font-medium text-[#93a0b8]">
              {t.club}
            </div>
          </div>
        </button>

        {/* Quiet model readiness indicator */}
        <div className="hidden items-center gap-2 text-xs text-[#93a0b8] md:flex">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              modelStatus.state === 'ready'
                ? 'bg-emerald-400'
                : modelStatus.state === 'loading'
                ? 'animate-pulse bg-amber-400'
                : 'bg-rose-400'
            }`}
          />
          <span className="font-mono text-[11px]">
            {modelStatus.state === 'ready'
              ? `CNN ready · ${modelStatus.classCount ?? 345} classes`
              : modelStatus.state === 'loading'
              ? 'Loading local model…'
              : 'Model unavailable'}
          </span>
        </div>

        {/* Navigation controls */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#0f1629] p-0.5">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => onLanguageChange(l.code)}
                className={`rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors ${
                  language === l.code
                    ? 'bg-white/10 text-[#f1f1f1]'
                    : 'text-[#6e7b94] hover:text-[#cbd5e1]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          <button
            onClick={onToggleSound}
            title="Toggle sound"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0f1629] text-[#93a0b8] transition-colors hover:border-white/20 hover:text-[#f1f1f1]"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5 opacity-60" />}
          </button>

          {screen !== 'welcome' && (
            <button
              onClick={() => onNavigate('welcome')}
              title="Home"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#0f1629] text-[#93a0b8] transition-colors hover:border-white/20 hover:text-[#f1f1f1]"
            >
              <Home className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            onClick={() => onNavigate('leaderboard')}
            title={t.leaderboard}
            className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
              screen === 'leaderboard'
                ? 'border-[#6a4fe3]/60 bg-[#6a4fe3]/15 text-[#f1f1f1]'
                : 'border-white/[0.08] bg-[#0f1629] text-[#93a0b8] hover:border-white/20 hover:text-[#f1f1f1]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.leaderboard}</span>
          </button>

          <button
            onClick={() => onNavigate('settings')}
            title={t.settings}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              screen === 'settings'
                ? 'border-[#6a4fe3]/60 bg-[#6a4fe3]/15 text-[#f1f1f1]'
                : 'border-white/[0.08] bg-[#0f1629] text-[#93a0b8] hover:border-white/20 hover:text-[#f1f1f1]'
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
