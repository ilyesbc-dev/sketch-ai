import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  Trophy,
  RotateCcw,
  ArrowRight,
  Save,
  Swords,
  Clock,
  Info,
} from 'lucide-react';
import type { BattleState, Language, RoundResult } from '../types';
import { getT } from '../i18n/translations';
import { submitScore } from '../services/api';

interface ResultsScreenProps {
  language: Language;
  result: RoundResult;
  battleState: BattleState | null;
  totalScore: number;
  successCount: number;
  attempts: number;
  onPlayAgain: () => void;
  onStartPlayer2: () => void;
  onViewLeaderboard: () => void;
  onScoreSaved: () => void;
}

function prettyLabel(raw: string): string {
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const ResultsScreen: React.FC<ResultsScreenProps> = ({
  language,
  result,
  battleState,
  totalScore,
  successCount,
  attempts,
  onPlayAgain,
  onStartPlayer2,
  onViewLeaderboard,
  onScoreSaved,
}) => {
  const t = getT(language);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [savedState, setSavedState] = useState<'idle' | 'saved' | 'device' | 'offline'>('idle');

  const top = result.predictions[0];
  const diag = result.diagnostics;
  const isBattleHandoff = battleState?.phase === 'handoff';
  const isBattleSummary = battleState?.phase === 'summary' && battleState.p1Result && battleState.p2Result;

  const handleSave = async () => {
    if (savingRef.current || savedState === 'saved' || savedState === 'device') return;
    savingRef.current = true;
    setSaving(true);
    const res = await submitScore({
      player_name: result.playerLabel || 'Visitor',
      score: result.pointsEarned,
      success_count: result.matched ? 1 : 0,
      attempts: 1,
      mode: result.mode,
      best_time_sec: result.timeUsedSec,
      top_challenge: result.challenge?.id ?? top?.label ?? null,
    });
    setSaving(false);
    savingRef.current = false;
    if (res.ok) {
      setSavedState(res.scope === 'device' ? 'device' : 'saved');
      onScoreSaved();
    } else {
      setSavedState('offline');
    }
  };

  // Build genuine diagnostic feedback derived strictly from real sketch & softmax metrics
  const diagnosticMessage = (() => {
    if (!diag) return null;
    if (diag.isTooSmall) {
      return 'Your sketch used a small area of the canvas — drawing larger helps the 28×28 CNN capture more detail.';
    }
    if (diag.isAmbiguous) {
      return `Close call — top two predictions were within ${(diag.confidenceMargin * 100).toFixed(1)}% of each other.`;
    }
    if (!result.recognizedConfident) {
      return 'Low top confidence across all 345 Quick, Draw! classes — try a simpler, bolder silhouette.';
    }
    return `Clear signal · margin +${(diag.confidenceMargin * 100).toFixed(1)}% over runner-up · ${diag.inferenceMs}ms local inference.`;
  })();

  if (isBattleSummary && battleState.p1Result && battleState.p2Result) {
    const p1 = battleState.p1Result;
    const p2 = battleState.p2Result;
    const p1Won =
      p1.pointsEarned > p2.pointsEarned ||
      (p1.pointsEarned === p2.pointsEarned && p1.timeUsedSec < p2.timeUsedSec);
    const isTie = p1.pointsEarned === p2.pointsEarned && p1.timeUsedSec === p2.timeUsedSec;

    return (
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-[#0f1629] px-3 py-1 font-mono text-[11px] font-medium text-[#93a0b8]">
            <Swords className="h-3.5 w-3.5 text-[#8b73f5]" />
            {t.results.battleSummary}
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-[#f1f1f1] sm:text-4xl">
            {isTie
              ? t.results.tie
              : `${t.results.winner}: ${p1Won ? p1.playerLabel : p2.playerLabel}`}
          </h1>
          <p className="mt-1.5 text-sm text-[#8d9ab2]">
            {battleState.challenge.emoji} {battleState.challenge.labels[language]}
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {[p1, p2].map((p, idx) => {
            const winner = !isTie && ((idx === 0 && p1Won) || (idx === 1 && !p1Won));
            return (
              <div
                key={idx}
                className={`surface-raised rounded-2xl p-5 ${
                  winner ? 'border-amber-400/60' : ''
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-display text-lg font-bold text-[#f1f1f1]">
                    {p.playerLabel}
                  </span>
                  {winner && (
                    <span className="rounded-md bg-amber-400/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                      WINNER
                    </span>
                  )}
                </div>
                <img
                  src={p.imageDataUrl}
                  alt={p.playerLabel}
                  className="aspect-[4/3] w-full rounded-xl border border-white/[0.08] bg-[#070b14] object-contain"
                />
                <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                  <div className="rounded-xl border border-white/[0.06] bg-[#070b14] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#7e8ca6]">{t.results.pointsEarned}</div>
                    <div className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[#f1f1f1]">
                      {p.pointsEarned}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.06] bg-[#070b14] p-3">
                    <div className="font-mono text-[10px] uppercase text-[#7e8ca6]">{t.results.timeUsed}</div>
                    <div className="mt-0.5 font-mono text-2xl font-bold tabular-nums text-[#cbd5e1]">
                      {p.timeUsedSec}s
                    </div>
                  </div>
                </div>
                {p.predictions[0] && (
                  <div className="mt-3 text-center text-xs text-[#8d9ab2]">
                    AI top guess: <strong className="text-[#f1f1f1]">{prettyLabel(p.predictions[0].label)}</strong>{' '}
                    <span className="font-mono tabular-nums">({Math.round(p.predictions[0].confidence * 100)}%)</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button onClick={onPlayAgain} className="btn-primary">
            <RotateCcw className="h-4 w-4" />
            {t.results.playAgain}
          </button>
          <button onClick={onViewLeaderboard} className="btn-secondary">
            <Trophy className="h-4 w-4 text-amber-400" />
            {t.results.viewLeaderboard}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6">
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Artwork Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-raised rounded-2xl p-4 lg:col-span-6"
        >
          <div className="mb-3 flex items-center justify-between text-xs text-[#93a0b8]">
            <span className="font-mono font-semibold uppercase">{result.playerLabel}</span>
            {result.challenge && (
              <span>
                Target:{' '}
                <strong className="text-[#f1f1f1]">
                  {result.challenge.emoji} {result.challenge.labels[language]}
                </strong>
              </span>
            )}
          </div>
          <img
            src={result.imageDataUrl}
            alt="Your sketch"
            className="aspect-[4/3] w-full rounded-xl border border-white/[0.08] bg-[#070b14] object-contain"
          />
          <div className="mt-3 flex items-center justify-between font-mono text-xs text-[#8d9ab2]">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span className="tabular-nums">{result.timeUsedSec}s</span>
            </span>
            {result.mode !== 'free' && (
              <span className="font-bold tabular-nums text-[#f1f1f1]">
                +{result.pointsEarned} PTS
              </span>
            )}
          </div>
        </motion.div>

        {/* Verdict & Real AI Breakdown */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="flex flex-col gap-4 lg:col-span-6"
        >
          <div className="surface-raised rounded-2xl p-6">
            <div className="flex items-start gap-3.5">
              {result.matched && result.recognizedConfident ? (
                <CheckCircle2 className="mt-0.5 h-8 w-8 shrink-0 text-emerald-400" />
              ) : (
                <XCircle className="mt-0.5 h-8 w-8 shrink-0 text-rose-400" />
              )}
              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#93a0b8]">
                  {!result.recognizedConfident
                    ? 'LOW CONFIDENCE'
                    : result.matched
                    ? t.results.successTitle
                    : t.results.closeTitle}
                </div>
                <h2 className="mt-0.5 font-display text-3xl font-bold tracking-tight text-[#f1f1f1]">
                  {!result.recognizedConfident
                    ? t.results.failTitle
                    : top
                    ? prettyLabel(top.label)
                    : t.results.failTitle}
                </h2>
              </div>
            </div>

            {/* Real Confidence Distribution */}
            <div className="mt-6 space-y-3.5 border-t border-white/[0.07] pt-5">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7e8ca6]">
                {t.results.topPredictions}
              </div>

              {result.predictions.map((pred, idx) => {
                const pct = Math.max(0.1, pred.confidence * 100);
                const isTarget =
                  result.challenge &&
                  pred.label.toLowerCase() === result.challenge.id.toLowerCase();
                return (
                  <div key={pred.label}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-[#f1f1f1]">
                        <span className="font-mono text-xs text-[#6e7b94]">0{idx + 1}</span>
                        <span>{prettyLabel(pred.label)}</span>
                        {isTarget && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
                            MATCH
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#cbd5e1]">
                        {pct.toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#070b14]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, pct)}%` }}
                        transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                        className={`h-full rounded-full ${
                          idx === 0 ? 'bg-[#22d3ee]' : 'bg-[#6a4fe3]/65'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Genuine Diagnostic Insight */}
            {diagnosticMessage && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-white/[0.06] bg-[#070b14] px-3.5 py-2.5 text-xs leading-relaxed text-[#93a0b8]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8b73f5]" />
                <span>{diagnosticMessage}</span>
              </div>
            )}

            {result.mode !== 'free' && (
              <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                <span className="text-xs font-medium text-[#93a0b8]">{t.results.pointsEarned}</span>
                <span className="font-mono text-2xl font-bold tabular-nums text-[#f1f1f1]">
                  +{result.pointsEarned}
                </span>
              </div>
            )}
          </div>

          {isBattleHandoff ? (
            <div className="surface rounded-2xl p-5 text-center">
              <h3 className="font-display text-xl font-bold text-[#f1f1f1]">
                {t.game.handoffTitle}
              </h3>
              <p className="mt-1 text-sm text-[#8d9ab2]">{t.game.handoffDesc}</p>
              <button onClick={onStartPlayer2} className="btn-primary mt-4 w-full py-3">
                <Swords className="h-4 w-4" />
                <span>{t.game.startP2}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2.5">
              <button onClick={onPlayAgain} className="btn-primary flex-1">
                <span>{result.mode === 'classic' ? t.results.tryAnother : t.results.playAgain}</span>
                <ArrowRight className={`h-4 w-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
              </button>

              {result.mode !== 'free' && (
                <button
                  onClick={handleSave}
                  disabled={saving || savedState === 'saved' || savedState === 'device'}
                  className="btn-secondary"
                >
                  <Save className="h-4 w-4 text-[#93a0b8]" />
                  <span>
                    {saving
                      ? t.results.saving
                      : savedState === 'device'
                      ? t.results.savedDevice
                      : savedState === 'saved'
                      ? t.results.saved
                      : t.results.saveScore}
                  </span>
                </button>
              )}

              <button onClick={onViewLeaderboard} className="btn-secondary px-3.5">
                <Trophy className="h-4 w-4 text-amber-400" />
              </button>
            </div>
          )}

          {savedState === 'offline' && (
            <p className="text-center text-xs text-amber-300">{t.results.backendOffline}</p>
          )}
        </motion.div>
      </div>
    </div>
  );
};
