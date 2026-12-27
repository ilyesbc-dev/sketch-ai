import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AnimatedBackground } from './components/AnimatedBackground';
import { Navbar } from './components/Navbar';
import { WelcomeScreen } from './pages/WelcomeScreen';
const CameraSetupScreen = lazy(() => import('./pages/CameraSetupScreen').then(m => ({default:m.CameraSetupScreen})));
const GameScreen = lazy(() => import('./pages/GameScreen').then(m => ({default:m.GameScreen})));
import { ResultsScreen } from './pages/ResultsScreen';
import { LeaderboardScreen } from './pages/LeaderboardScreen';
import { SettingsScreen } from './pages/SettingsScreen';
import { pickRandomChallenge } from './game/challenges';
import { sketchClassifier } from './recognition/sketchClassifier';
import { sfx } from './services/sound';
import type {
  BattleState,
  ChallengeCategory,
  ChallengeItem,
  GameMode,
  GameSettings,
  Language,
  ModelStatus,
  RoundResult,
  Screen,
} from './types';

const STORAGE_KEY = 'sketch_ai_arena_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  language: 'en',
  cameraId: '',
  sensitivity: 0.55,
  brushColor: '#22d3ee',
  brushSize: 14,
  neonGlow: true,
  soundEnabled: true,
  playerName: 'Visitor',
  player2Name: 'Player 2',
};

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export const App: React.FC = () => {
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [screen, setScreen] = useState<Screen>('welcome');
  const [mode, setMode] = useState<GameMode>('classic');
  const [category, setCategory] = useState<ChallengeCategory | 'all'>('all');
  const [modelStatus, setModelStatus] = useState<ModelStatus>({ state: 'idle' });
  const [challenge, setChallenge] = useState<ChallengeItem | null>(null);
  const [lastResult, setLastResult] = useState<RoundResult | null>(null);
  const [battleState, setBattleState] = useState<BattleState | null>(null);

  // Session score tracker for Classic mode
  const [totalScore, setTotalScore] = useState(0);
  const [successCount, setSuccessCount] = useState(0);
  const [attempts, setAttempts] = useState(0);

  // Persist settings & apply RTL/LTR direction for Arabic
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = settings.language;
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [settings]);

  // Preload local Quick, Draw! CNN model on startup
  useEffect(() => {
    sketchClassifier.load((status) => setModelStatus(status));
  }, []);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const startSession = useCallback(
    (selectedMode: GameMode) => {
      sfx.click(settings.soundEnabled);
      setMode(selectedMode);
      const classes = sketchClassifier.getClasses();
      const first = pickRandomChallenge(undefined, category, classes);

      if (selectedMode === 'battle') {
        setBattleState({
          phase: 'p1',
          challenge: first,
          p1Result: null,
          p2Result: null,
        });
        setChallenge(first);
      } else if (selectedMode === 'classic') {
        setBattleState(null);
        setChallenge(first);
      } else {
        setBattleState(null);
        setChallenge(null);
      }

      setTotalScore(0);
      setSuccessCount(0);
      setAttempts(0);
      setScreen('game');
    },
    [category, settings.soundEnabled]
  );

  const handleCategoryChange = useCallback((cat: ChallengeCategory | 'all') => {
    setCategory(cat);
    const classes = sketchClassifier.getClasses();
    setChallenge(pickRandomChallenge(undefined, cat, classes));
  }, []);

  const handleNewChallenge = useCallback(() => {
    sfx.click(settings.soundEnabled);
    const classes = sketchClassifier.getClasses();
    setChallenge((prev) => pickRandomChallenge(prev?.id, category, classes));
  }, [category, settings.soundEnabled]);

  const handleRoundComplete = useCallback(
    (result: RoundResult) => {
      setLastResult(result);

      if (result.mode === 'battle' && battleState) {
        if (battleState.phase === 'p1') {
          setBattleState({
            ...battleState,
            phase: 'handoff',
            p1Result: result,
          });
        } else if (battleState.phase === 'p2') {
          setBattleState({
            ...battleState,
            phase: 'summary',
            p2Result: result,
          });
        }
      } else if (result.mode === 'classic') {
        setAttempts((a) => a + 1);
        if (result.matched) {
          setSuccessCount((s) => s + 1);
          setTotalScore((sc) => sc + result.pointsEarned);
        }
      }

      setScreen('results');
    },
    [battleState]
  );

  const handleStartPlayer2 = useCallback(() => {
    if (!battleState) return;
    sfx.click(settings.soundEnabled);
    setBattleState({ ...battleState, phase: 'p2' });
    setChallenge(battleState.challenge);
    setScreen('game');
  }, [battleState, settings.soundEnabled]);

  const handlePlayAgain = useCallback(() => {
    sfx.click(settings.soundEnabled);
    const classes = sketchClassifier.getClasses();
    if (mode === 'battle') {
      const next = pickRandomChallenge(challenge?.id, 'all', classes);
      setBattleState({
        phase: 'p1',
        challenge: next,
        p1Result: null,
        p2Result: null,
      });
      setChallenge(next);
    } else if (mode === 'classic') {
      setChallenge(pickRandomChallenge(challenge?.id, category, classes));
    }
    setScreen('game');
  }, [mode, challenge?.id, category, settings.soundEnabled]);

  const activePlayerLabel =
    mode === 'battle' && battleState?.phase === 'p2'
      ? settings.player2Name || 'Player 2'
      : settings.playerName || 'Visitor';

  return (
    <div className="relative min-h-screen overflow-x-hidden text-[#f1f1f1]">
      <AnimatedBackground />

      <Navbar
        screen={screen}
        language={settings.language}
        soundEnabled={settings.soundEnabled}
        modelStatus={modelStatus}
        onNavigate={(s) => {
          sfx.click(settings.soundEnabled);
          setScreen(s);
        }}
        onLanguageChange={(lang: Language) => {
          sfx.click(settings.soundEnabled);
          updateSettings({ language: lang });
        }}
        onToggleSound={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
      />

      <main className="relative z-10">
        <Suspense fallback={<p role="status" className="mx-auto mt-20 text-center text-[#93a0b8]">Loading arena…</p>}>
        {screen === 'welcome' && (
          <WelcomeScreen
            language={settings.language}
            selectedMode={mode}
            onSelectMode={(m) => {
              sfx.click(settings.soundEnabled);
              setMode(m);
            }}
            onEnterArena={(m) => startSession(m)}
            onOpenSetup={() => {
              sfx.click(settings.soundEnabled);
              setScreen('setup');
            }}
          />
        )}

        {screen === 'setup' && (
          <CameraSetupScreen
            language={settings.language}
            mode={mode}
            settings={settings}
            modelStatus={modelStatus}
            onUpdateSettings={updateSettings}
            onStartGame={() => startSession(mode)}
            onBack={() => setScreen('welcome')}
          />
        )}

        {screen === 'game' && (
          <GameScreen
            language={settings.language}
            mode={mode}
            challenge={challenge}
            category={category}
            onChangeCategory={handleCategoryChange}
            totalScore={mode === 'battle' ? 0 : totalScore}
            settings={settings}
            modelStatus={modelStatus}
            playerLabel={activePlayerLabel}
            onUpdateSettings={updateSettings}
            onRoundComplete={handleRoundComplete}
            onNewChallenge={handleNewChallenge}
            onExit={() => setScreen('welcome')}
          />
        )}

        {screen === 'results' && lastResult && (
          <ResultsScreen
            language={settings.language}
            result={lastResult}
            battleState={battleState}
            totalScore={totalScore}
            successCount={successCount}
            attempts={attempts}
            onPlayAgain={handlePlayAgain}
            onStartPlayer2={handleStartPlayer2}
            onViewLeaderboard={() => setScreen('leaderboard')}
            onScoreSaved={() => {}}
          />
        )}

        {screen === 'leaderboard' && (
          <LeaderboardScreen
            language={settings.language}
            currentPlayer={settings.playerName}
            onBack={() => setScreen('welcome')}
          />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onUpdate={updateSettings}
            onBack={() => setScreen('welcome')}
          />
        )}
        </Suspense>
      </main>
    </div>
  );
};

export default App;
