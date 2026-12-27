export type Language = 'en' | 'fr' | 'ar';

export type Screen =
  | 'welcome'
  | 'setup'
  | 'game'
  | 'results'
  | 'leaderboard'
  | 'settings';

export type GameMode = 'classic' | 'free' | 'battle';

export type GestureType =
  | 'NONE'
  | 'DRAW'       // Index finger up
  | 'MOVE'       // Two fingers up
  | 'CLEAR'      // Closed fist (held)
  | 'SUBMIT'     // Thumbs up (held)
  | 'PAUSE';     // Open palm (held)

export type ChallengeCategory =
  | 'animals'
  | 'food'
  | 'vehicles'
  | 'technology'
  | 'objects'
  | 'nature';

export interface ChallengeItem {
  id: string;        // Matches exact Quick, Draw! / DoodleNet label
  category: ChallengeCategory;
  emoji: string;
  labels: Record<Language, string>;
}

export interface Prediction {
  label: string;
  confidence: number; // 0..1 genuine softmax probability from the neural net
}

export interface ModelStatus {
  state: 'idle' | 'loading' | 'ready' | 'error';
  message?: string;
  classCount?: number;
}

export interface VisionStatus {
  state: 'idle' | 'loading' | 'ready' | 'error';
  handDetected: boolean;
  gesture: GestureType;
  holdProgress: number; // 0..1 for deliberate gestures (CLEAR, SUBMIT, PAUSE)
  message?: string;
}

export interface GameSettings {
  language: Language;
  cameraId: string;
  sensitivity: number;      // 0.25..0.9 smoothing alpha / gesture threshold
  brushColor: string;
  brushSize: number;
  neonGlow: boolean;
  soundEnabled: boolean;
  playerName: string;
  player2Name: string;
}

export interface SketchDiagnostics {
  inkCoverage: number;      // 0..1 fraction of 28x28 grid with active ink
  aspectRatio: number;      // width / height of bounding box
  isTooSmall: boolean;      // bounding box smaller than ideal
  isAmbiguous: boolean;     // top-1 vs top-2 margin is very narrow
  confidenceMargin: number; // p1 - p2
  inferenceMs: number;      // real measured inference time in ms
}

export interface RoundResult {
  mode: GameMode;
  challenge: ChallengeItem | null;
  imageDataUrl: string;
  predictions: Prediction[];
  matched: boolean;
  recognizedConfident: boolean;
  timeUsedSec: number;
  pointsEarned: number;
  playerLabel: string;
  savedToLeaderboard?: boolean;
  diagnostics?: SketchDiagnostics;
}

export interface BattleState {
  phase: 'p1' | 'handoff' | 'p2' | 'summary';
  challenge: ChallengeItem;
  p1Result: RoundResult | null;
  p2Result: RoundResult | null;
}

export interface LeaderboardEntry {
  id: number;
  player_name: string;
  score: number;
  success_count: number;
  attempts: number;
  mode: string;
  best_time_sec: number | null;
  top_challenge: string | null;
  created_at: string;
}

export interface ArenaStats {
  total_games: number;
  total_sketches: number;
  total_recognized: number;
  recognition_rate: number;
  top_score: number;
  unique_players: number;
}
