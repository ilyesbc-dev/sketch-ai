import React from 'react';
import { motion } from 'framer-motion';
import { Zap, Palette, Swords, ArrowRight, Camera, Cpu, Eye, WifiOff } from 'lucide-react';
import type { GameMode, Language } from '../types';
import { getT } from '../i18n/translations';

interface WelcomeScreenProps {
  language: Language;
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onEnterArena: (mode: GameMode) => void;
  onOpenSetup: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  language,
  selectedMode,
  onSelectMode,
  onEnterArena,
  onOpenSetup,
}) => {
  const t = getT(language);

  const modes: {
    id: GameMode;
    title: string;
    desc: string;
    icon: React.ReactNode;
    meta: string;
  }[] = [
    {
      id: 'classic',
      title: t.modeClassic,
      desc: t.modeClassicDesc,
      icon: <Zap className="h-4 w-4" />,
      meta: '30S · 6 CAT',
    },
    {
      id: 'free',
      title: t.modeFree,
      desc: t.modeFreeDesc,
      icon: <Palette className="h-4 w-4" />,
      meta: 'SANDBOX',
    },
    {
      id: 'battle',
      title: t.modeBattle,
      desc: t.modeBattleDesc,
      icon: <Swords className="h-4 w-4" />,
      meta: '2 PLAYERS',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
      {/* Editorial Hero */}
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7"
        >
          <div className="mb-5 inline-flex items-center gap-2 rounded-md border border-white/[0.1] bg-[#0f1629] px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-[#93a0b8]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#6a4fe3]" />
            <span>{t.club} · Interactive Exhibition</span>
          </div>

          <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-[-0.03em] text-[#f1f1f1] sm:text-6xl lg:text-[4.4rem]">
            Sketch{' '}
            <motion.span
              className="inline-block text-[#8b73f5]"
              animate={{ opacity: [0.85, 1, 0.85] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              AI
            </motion.span>{' '}
            Arena
          </h1>

          <p className="mt-4 font-display text-lg font-medium tracking-tight text-[#cbd5e1] sm:text-xl">
            {t.tagline}
          </p>

          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#8d9ab2]">
            {t.subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onEnterArena(selectedMode)}
              className="group btn-primary px-7 py-3.5 text-[15px]"
            >
              <span>{t.startArena}</span>
              <ArrowRight
                className={`h-4 w-4 transition-transform duration-150 ${
                  language === 'ar'
                    ? 'rotate-180 group-hover:-translate-x-1'
                    : 'group-hover:translate-x-1'
                }`}
              />
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={onOpenSetup}
              className="btn-secondary px-5 py-3.5 text-[15px]"
            >
              <Camera className="h-4 w-4 text-[#93a0b8]" />
              <span>{t.quickSetup}</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Preview Frame with subtle live-drawing animation */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
            className="surface-raised overflow-hidden rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
              <div className="flex items-center gap-2 font-mono text-[11px] text-[#93a0b8]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#22d3ee]" />
                <span>air-canvas.preview</span>
              </div>
              <span className="kbd-tag">345 classes</span>
            </div>

            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#070b14] p-6">
              <div className="cyber-grid pointer-events-none absolute inset-0 opacity-70" />

              {/* Subtle scanning line sweeping softly down the canvas */}
              <motion.div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#22d3ee]/45 to-transparent"
                animate={{ top: ['0%', '100%'], opacity: [0, 0.7, 0] }}
                transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut' }}
              />

              <svg viewBox="0 0 260 190" className="relative h-full w-full">
                {/* Clean continuous cat doodle animation */}
                <motion.path
                  d="M78 135 C62 115 62 85 78 65 L86 32 L114 55 C124 52 136 52 146 55 L174 32 L182 65 C198 85 198 115 182 135 C165 154 95 154 78 135 Z"
                  fill="none"
                  stroke="#f1f1f1"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: [0, 1, 1, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.path
                  d="M106 94 L106 96 M154 94 L154 96 M122 112 Q130 122 138 112"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: [0, 0, 1, 1, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.path
                  d="M62 104 L92 108 M62 116 L92 114 M198 104 L168 108 M198 116 L168 114"
                  fill="none"
                  stroke="#8b73f5"
                  strokeWidth="3"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: [0, 0, 1, 1, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                />
                {/* Subtle animated fingertip cursor gliding along sketch */}
                <motion.circle
                  r="5"
                  fill="#22d3ee"
                  animate={{
                    cx: [78, 86, 130, 174, 182, 130, 78],
                    cy: [135, 32, 53, 32, 135, 148, 135],
                    opacity: [0.9, 1, 1, 1, 1, 0.7, 0.2],
                  }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.circle
                  r="11"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="1.5"
                  animate={{
                    cx: [78, 86, 130, 174, 182, 130, 78],
                    cy: [135, 32, 53, 32, 135, 148, 135],
                    opacity: [0.45, 0.6, 0.6, 0.6, 0.6, 0.35, 0],
                    scale: [0.9, 1.15, 0.95, 1.15, 0.95, 1.05, 0.85],
                  }}
                  transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                />
              </svg>

              {/* Corner crosshair readout */}
              <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between font-mono text-[11px] text-[#7e8ca6]">
                <span>INDEX_TIP · 60Hz</span>
                <motion.span
                  className="text-[#22d3ee]"
                  animate={{ opacity: [0.55, 1, 0.55] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                >
                  LOCAL CNN
                </motion.span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2.5 text-xs text-[#93a0b8]">
              <div className="flex items-center gap-2">
                <img
                  src="/club-logo.png"
                  alt="Skikda I-Tech Club"
                  className="club-logo-white h-4 w-4 opacity-75"
                />
                <span>{t.club}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#6a4fe3]" title="#6a4fe3" />
                <span className="h-2.5 w-2.5 rounded-sm bg-[#25005e]" title="#25005e" />
                <span className="h-2.5 w-2.5 rounded-sm bg-[#f1f1f1]" title="#f1f1f1" />
                <span className="h-2.5 w-2.5 rounded-sm border border-white/20 bg-[#0a1121]" title="#0a1121" />
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>

      {/* Mode Selection — Clean 3-column architectural selector */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.14 }}
        className="mt-14"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[#93a0b8]">
            {t.modesTitle}
          </h2>
          <span className="hidden font-mono text-[11px] text-[#6e7b94] sm:inline">
            Double-click to launch directly
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {modes.map((m, idx) => {
            const active = selectedMode === m.id;
            return (
              <motion.button
                key={m.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.16 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelectMode(m.id)}
                onDoubleClick={() => onEnterArena(m.id)}
                className={`group relative rounded-2xl border p-5 text-start transition-colors duration-150 ${
                  active
                    ? 'border-[#6a4fe3] bg-[#141736]'
                    : 'border-white/[0.08] bg-[#0f1629] hover:border-white/[0.18] hover:bg-[#121a30]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      active
                        ? 'bg-[#6a4fe3] text-white'
                        : 'bg-white/[0.05] text-[#cbd5e1] group-hover:bg-white/[0.09]'
                    }`}
                  >
                    {m.icon}
                  </div>
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[#7e8ca6]">
                    {m.meta}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-lg font-bold tracking-tight text-[#f1f1f1]">
                  {m.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#8d9ab2]">
                  {m.desc}
                </p>

                <div
                  className={`mt-4 h-0.5 w-8 rounded-full transition-all duration-200 ${
                    active ? 'w-14 bg-[#6a4fe3]' : 'bg-white/10 group-hover:bg-white/25'
                  }`}
                />
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      {/* Quiet Spec Row */}
      <div className="mt-12 grid gap-6 border-t border-white/[0.07] pt-8 sm:grid-cols-3">
        {[
          { icon: <Eye className="h-4 w-4 text-[#22d3ee]" />, title: t.features.vision, desc: t.features.visionDesc },
          { icon: <Cpu className="h-4 w-4 text-[#8b73f5]" />, title: t.features.localAi, desc: t.features.localAiDesc },
          { icon: <WifiOff className="h-4 w-4 text-emerald-400" />, title: t.features.offline, desc: t.features.offlineDesc },
        ].map((f, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-[#0f1629]">
              {f.icon}
            </div>
            <div>
              <div className="font-display text-sm font-semibold text-[#f1f1f1]">{f.title}</div>
              <div className="mt-0.5 text-xs leading-relaxed text-[#7e8ca6]">{f.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
