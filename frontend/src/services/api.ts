import type { ArenaStats, LeaderboardEntry } from '../types';

const API_BASE = '/api';
const KEY = 'sketch-ai-local-scores-v1';
type Payload = Pick<LeaderboardEntry,'player_name'|'score'|'success_count'|'attempts'|'mode'|'best_time_sec'|'top_challenge'>;
type Scope = 'device' | 'server';
let capability: { promise: Promise<boolean>; at: number } | undefined;

async function serverWrites(): Promise<boolean> {
  if (capability && Date.now() - capability.at < 15000) return capability.promise;
  const promise = (async () => {
    try {
      const r = await fetch(API_BASE + '/health', { signal: AbortSignal.timeout(1800), cache: 'no-store' });
      return r.ok && (await r.json()).score_writes === true;
    } catch { return false; }
  })();
  capability = {promise, at: Date.now()};
  return promise;
}

function readLocal(): LeaderboardEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0,200).filter((x): x is LeaderboardEntry => !!x && typeof x.player_name === 'string' && typeof x.created_at === 'string' && typeof x.mode === 'string' && Number.isFinite(x.score) && Number.isFinite(x.success_count) && Number.isFinite(x.attempts));
  } catch { return []; }
}

function localBoard(limit: number, mode?: string) {
  return readLocal().filter(x=>!mode || mode==='all' || x.mode===mode)
    .sort((a,b)=>b.score-a.score || b.success_count-a.success_count || a.created_at.localeCompare(b.created_at)).slice(0,limit);
}

function localStats(): ArenaStats {
  const all = readLocal();
  const attempts=all.reduce((a,x)=>a+x.attempts,0), hits=all.reduce((a,x)=>a+x.success_count,0);
  return {total_games:all.length,total_sketches:attempts,total_recognized:hits,recognition_rate:attempts?Math.round(hits/attempts*1000)/10:0,top_score:Math.max(0,...all.map(x=>x.score)),unique_players:new Set(all.map(x=>x.player_name.toLowerCase())).size};
}

export async function fetchLeaderboard(limit=10, mode?:string): Promise<{entries:LeaderboardEntry[];scope:Scope}> {
  if (await serverWrites()) {
    try {
      const params=new URLSearchParams({limit:String(limit)});
      if(mode && mode!=='all') params.set('mode',mode);
      const r=await fetch(API_BASE+'/leaderboard?'+params, {signal:AbortSignal.timeout(3000)});
      if(r.ok) return {entries:await r.json(),scope:'server'};
    } catch { /* Device mode remains playable. */ }
  }
  return {entries:localBoard(limit,mode),scope:'device'};
}

export async function fetchStats(scope:Scope): Promise<ArenaStats|null> {
  if(scope==='server') {
    try {const r=await fetch(API_BASE+'/stats',{signal:AbortSignal.timeout(3000)}); if(r.ok) return await r.json();} catch {}
    return null;
  }
  return localStats();
}

export async function submitScore(payload:Payload): Promise<{ok:boolean;scope?:Scope;entry?:LeaderboardEntry}> {
  if(await serverWrites()) {
    try {
      const r=await fetch(API_BASE+'/scores',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(4000)});
      if(r.ok) return {ok:true,scope:'server',entry:await r.json()};
      // Do not silently retry a server write or duplicate an uncertain submission.
      if(r.status!==403) return {ok:false};
    } catch {return {ok:false};}
  }
  try {
    const entry={...payload,id:Date.now(),created_at:new Date().toISOString()};
    const entries=[entry,...readLocal()].slice(0,200);
    localStorage.setItem(KEY,JSON.stringify(entries));
    return {ok:true,scope:'device',entry};
  } catch {return {ok:false};}
}
