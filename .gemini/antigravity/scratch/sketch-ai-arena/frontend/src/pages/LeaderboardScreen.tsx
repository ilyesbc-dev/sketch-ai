import React, { useEffect, useState } from 'react';
import { Trophy, RefreshCw, AlertCircle, Users, Zap, Target, Award, ArrowLeft } from 'lucide-react';
import type { ArenaStats, Language, LeaderboardEntry } from '../types';
import { getT } from '../i18n/translations';
import { fetchLeaderboard, fetchStats } from '../services/api';

interface LeaderboardScreenProps {
  language: Language;
  currentPlayer: string;
  onBack: () => void;
}

export const LeaderboardScreen: React.FC<LeaderboardScreenProps> = ({
  language,
  currentPlayer,
  onBack,
}) => {
  const t = getT(language);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [stats, setStats] = useState<ArenaStats | null>(null);
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(true);
  const [modeFilter, setModeFilter] = useState<'all' | 'classic' | 'battle'>('all');

  const load = async (filter: 'all' | 'classic' | 'battle') => {
    setLoading(true);
    const [lbRes, statsRes] = await Promise.all([
      fetchLeaderboard(10, filter),
      fetchStats(),
    ]);
    setEntries(lbRes.entries);
    setOnline(lbRes.online);
    setStats(statsRes);
    setLoading(false);
  };

  useEffect(() => {
    load(modeFilter);
  }, [modeFilter]);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-[#f1f1f1] sm:text-3xl">
            <Trophy className="h-6 w-6 text-amber-400" />
            {t.lb.title}
          </h1>
          <p className="mt-1 text-sm text-[#8d9ab2]">{t.lb.subtitle}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => load(modeFilter)} className="btn-secondary px-3">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button onClick={onBack} className="btn-secondary">
            <ArrowLeft className={`h-4 w-4 ${language === 'ar' ? 'rotate-180' : ''}`} />
            <span>{t.back}</span>
          </button>
        </div>
      </div>

      {/* Stats Strip */}
      {stats && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { icon: <Zap className="h-3.5 w-3.5 text-[#22d3ee]" />, label: t.lb.statsGames, value: stats.total_games },
            { icon: <Target className="h-3.5 w-3.5 text-emerald-400" />, label: t.lb.statsRate, value: `${stats.recognition_rate}%` },
            { icon: <Award className="h-3.5 w-3.5 text-amber-400" />, label: t.lb.statsTop, value: stats.top_score },
            { icon: <Users className="h-3.5 w-3.5 text-[#8b73f5]" />, label: t.lb.statsPlayers, value: stats.unique_players },
          ].map((s, i) => (
            <div key={i} className="surface rounded-2xl p-4">
              <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-[#7e8ca6]">
                {s.icon}
                {s.label}
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[#f1f1f1]">
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filter Tabs */}
      <div className="mb-3 flex gap-1.5">
        {(['all', 'classic', 'battle'] as const).map((m) => (
          <button
            key={m}
            onClick={() => setModeFilter(m)}
            className={`rounded-lg px-3.5 py-1.5 font-mono text-xs font-semibold uppercase transition-colors ${
              modeFilter === m
                ? 'bg-[#6a4fe3] text-white'
                : 'border border-white/[0.08] bg-[#0f1629] text-[#8d9ab2] hover:text-white'
            }`}
          >
            {m === 'all' ? t.lb.allModes : m}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="surface-raised overflow-hidden rounded-2xl">
        {!online ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <AlertCircle className="mb-3 h-8 w-8 text-amber-400" />
            <p className="text-sm font-medium text-[#f1f1f1]">{t.lb.offline}</p>
            <code className="mt-3 rounded-lg border border-white/10 bg-[#070b14] px-3 py-1.5 font-mono text-xs text-[#22d3ee]">
              uvicorn app.main:app --reload --port 8000
            </code>
          </div>
        ) : entries.length === 0 && !loading ? (
          <div className="p-12 text-center text-sm text-[#8d9ab2]">{t.lb.empty}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start">
              <thead>
                <tr className="border-b border-white/[0.07] bg-[#070b14]/60 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#7e8ca6]">
                  <th className="px-5 py-3 text-start">{t.lb.rank}</th>
                  <th className="px-5 py-3 text-start">{t.lb.player}</th>
                  <th className="px-5 py-3 text-start">{t.lb.score}</th>
                  <th className="px-5 py-3 text-start">{t.lb.hits}</th>
                  <th className="px-5 py-3 text-start">{t.lb.mode}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {entries.map((entry, idx) => {
                  const isCurrent =
                    currentPlayer &&
                    entry.player_name.toLowerCase() === currentPlayer.toLowerCase();
                  return (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        isCurrent ? 'bg-[#6a4fe3]/12' : 'hover:bg-white/[0.025]'
                      }`}
                    >
                      <td className="px-5 py-3.5 font-mono text-sm font-bold tabular-nums text-[#93a0b8]">
                        {idx < 3 ? ['01', '02', '03'][idx] : String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="px-5 py-3.5 font-display text-sm font-semibold text-[#f1f1f1]">
                        {entry.player_name}
                        {isCurrent && (
                          <span className="ml-2 rounded bg-[#22d3ee]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#22d3ee]">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-base font-bold tabular-nums text-[#f1f1f1]">
                        {entry.score}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-emerald-400">
                        {entry.success_count}/{entry.attempts}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#93a0b8]">
                          {entry.mode}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
