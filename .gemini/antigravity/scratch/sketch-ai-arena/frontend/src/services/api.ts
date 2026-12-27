import type { ArenaStats, LeaderboardEntry } from '../types';

const API_BASE = '/api';

export async function fetchLeaderboard(
  limit = 10,
  mode?: string
): Promise<{ entries: LeaderboardEntry[]; online: boolean }> {
  try {
    const params = new URLSearchParams({ limit: String(limit) });
    if (mode && mode !== 'all') params.set('mode', mode);
    const res = await fetch(`${API_BASE}/leaderboard?${params.toString()}`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as LeaderboardEntry[];
    return { entries: data, online: true };
  } catch {
    return { entries: [], online: false };
  }
}

export async function fetchStats(): Promise<ArenaStats | null> {
  try {
    const res = await fetch(`${API_BASE}/stats`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as ArenaStats;
  } catch {
    return null;
  }
}

export async function submitScore(payload: {
  player_name: string;
  score: number;
  success_count: number;
  attempts: number;
  mode: string;
  best_time_sec?: number | null;
  top_challenge?: string | null;
}): Promise<{ ok: boolean; entry?: LeaderboardEntry }> {
  try {
    const res = await fetch(`${API_BASE}/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { ok: false };
    const entry = (await res.json()) as LeaderboardEntry;
    return { ok: true, entry };
  } catch {
    return { ok: false };
  }
}
