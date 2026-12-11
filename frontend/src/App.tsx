import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import { Navbar, type NavTab } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { GamePlayView } from './components/GamePlayView';
import { GameSummaryView } from './components/GameSummaryView';
import { LeaderboardView } from './components/LeaderboardView';
import { AtlasView } from './components/AtlasView';
import type {
  AutocompleteHints,
  GameSessionDto,
  GameSettings,
  LeaderboardEntry,
  PlayerSummary,
  SubmitAnswerResponse,
} from './types/geotrivia';

const STORAGE_KEY_SETTINGS = 'geotrivia_settings_v1';

function loadSavedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        playerName: typeof parsed.playerName === 'string' ? parsed.playerName : '',
        category: parsed.category || 'all',
        inputMode: parsed.inputMode || 'mixed',
        difficulty: parsed.difficulty || 'all',
        questionCount: parsed.questionCount || 10,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    playerName: '',
    category: 'all',
    inputMode: 'mixed',
    difficulty: 'all',
    questionCount: 10,
  };
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('play');
  const [settings, setSettings] = useState<GameSettings>(loadSavedSettings);
  const [player, setPlayer] = useState<PlayerSummary | null>(null);
  const [session, setSession] = useState<GameSessionDto | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [hints, setHints] = useState<AutocompleteHints | null>(null);
  const [topScores, setTopScores] = useState<LeaderboardEntry[]>([]);
  const [totalCountries, setTotalCountries] = useState<number>(135);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshHomeMeta = async () => {
    try {
      const [health, lb] = await Promise.all([
        api.health(),
        api.getLeaderboard({ limit: 6 }),
      ]);
      if (health.countriesCount) setTotalCountries(health.countriesCount);
      setTopScores(lb);
    } catch {
      // backend might still be starting
    }
  };

  useEffect(() => {
    void refreshHomeMeta();
    api
      .getHints()
      .then(setHints)
      .catch(() => undefined);
  }, []);

  const handleStartGame = async (nextSettings: GameSettings) => {
    setStarting(true);
    setError(null);
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(nextSettings));
      setSettings(nextSettings);

      const newSession = await api.createGame(nextSettings);
      setPlayer(newSession.player);
      setSession(newSession);
      setShowSummary(false);
      setActiveTab('play');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start game. Is the Geotrivia API running?',
      );
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (
    questionId: string,
    answer: string,
  ): Promise<SubmitAnswerResponse> => {
    if (!session) throw new Error('No active session');
    const resp = await api.submitAnswer(session.id, questionId, answer);

    setSession((prev) => {
      if (!prev) return prev;
      const updatedQuestions = prev.questions.map((q) =>
        q.id === resp.question.id ? resp.question : q,
      );
      return {
        ...prev,
        ...resp.session,
        questions: updatedQuestions,
      };
    });

    if (resp.session.status === 'completed') {
      void refreshHomeMeta();
      setPlayer((prev) =>
        prev
          ? {
              ...prev,
              bestScore: Math.max(prev.bestScore, resp.session.score),
              gamesPlayed: prev.gamesPlayed + 1,
            }
          : prev,
      );
    }

    return resp;
  };

  const handleSelectTab = (tab: NavTab) => {
    if (tab === 'play' && showSummary) {
      setSession(null);
      setShowSummary(false);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        player={player}
        inGame={Boolean(session && !showSummary)}
        totalCountries={totalCountries}
      />

      <main className="flex-1">
        {activeTab === 'leaderboard' ? (
          <LeaderboardView currentPlayerName={player?.name || settings.playerName} />
        ) : activeTab === 'atlas' ? (
          <AtlasView />
        ) : session && showSummary ? (
          <GameSummaryView
            session={session}
            onPlayAgain={() => void handleStartGame(settings)}
            onChangeMode={() => {
              setSession(null);
              setShowSummary(false);
            }}
            onViewLeaderboard={() => {
              setActiveTab('leaderboard');
            }}
            restarting={starting}
          />
        ) : session ? (
          <GamePlayView
            session={session}
            hints={hints}
            onSubmitAnswer={handleSubmitAnswer}
            onFinishSession={() => setShowSummary(true)}
            onQuit={() => {
              setSession(null);
              setShowSummary(false);
              void refreshHomeMeta();
            }}
          />
        ) : (
          <HomeView
            initialSettings={settings}
            onStartGame={handleStartGame}
            starting={starting}
            error={error}
            topScores={topScores}
            onViewLeaderboard={() => setActiveTab('leaderboard')}
            totalCountries={totalCountries}
          />
        )}
      </main>

      <footer className="border-t border-emerald-900/[0.08] py-4 text-center text-xs text-emerald-900/55">
        Geotrivia · Built with React, NestJS & Docker · 135 Countries
      </footer>
    </div>
  );
}

export default App;
