import React, { useState } from 'react';
import {
  Flag as FlagIcon,
  Landmark,
  Users,
  Coins,
  Map,
  Sparkles,
  Keyboard,
  LayoutGrid,
  Shuffle,
  Play,
  Dices,
  Trophy,
  ArrowRight,
} from 'lucide-react';
import type {
  DifficultyLevel,
  GameCategory,
  GameSettings,
  InputMode,
  LeaderboardEntry,
} from '../types/geotrivia';

interface HomeViewProps {
  initialSettings: GameSettings;
  onStartGame: (settings: GameSettings) => Promise<void>;
  starting: boolean;
  error: string | null;
  topScores: LeaderboardEntry[];
  onViewLeaderboard: () => void;
  totalCountries: number;
}

const EXPLORER_ADJECTIVES = [
  'Emerald',
  'Verdant',
  'Alpine',
  'Coastal',
  'Nordic',
  'Tropical',
  'Atlas',
  'Meridian',
];
const EXPLORER_NOUNS = [
  'Voyager',
  'Navigator',
  'Cartographer',
  'Pathfinder',
  'Nomad',
  'Scout',
  'Compass',
  'Ranger',
];

const CATEGORIES: Array<{
  id: GameCategory;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'all',
    label: 'World Tour',
    desc: 'All topics mixed',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'flag',
    label: 'Flags',
    desc: 'Identify national flags',
    icon: <FlagIcon className="w-4 h-4" />,
  },
  {
    id: 'capital',
    label: 'Capitals',
    desc: 'Name capital cities',
    icon: <Landmark className="w-4 h-4" />,
  },
  {
    id: 'population',
    label: 'Populations',
    desc: 'Estimate or compare',
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: 'currency',
    label: 'Currencies',
    desc: 'Bonus: coins & codes',
    icon: <Coins className="w-4 h-4" />,
  },
  {
    id: 'region',
    label: 'Regions',
    desc: 'Bonus: continents',
    icon: <Map className="w-4 h-4" />,
  },
];

const INPUT_MODES: Array<{
  id: InputMode;
  label: string;
  sublabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'mixed',
    label: 'Mixed',
    sublabel: 'Visual + Typing',
    icon: <Shuffle className="w-4 h-4" />,
  },
  {
    id: 'choice',
    label: 'Choose Visual',
    sublabel: 'Pick images & cards',
    icon: <LayoutGrid className="w-4 h-4" />,
  },
  {
    id: 'type',
    label: 'Type Answer',
    sublabel: '+25% score bonus',
    icon: <Keyboard className="w-4 h-4" />,
  },
];

const DIFFICULTIES: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Standard' },
  { id: 'hard', label: 'Master' },
  { id: 'all', label: 'All Nations' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  initialSettings,
  onStartGame,
  starting,
  error,
  topScores,
  onViewLeaderboard,
  totalCountries,
}) => {
  const [playerName, setPlayerName] = useState(initialSettings.playerName);
  const [category, setCategory] = useState<GameCategory>(
    initialSettings.category,
  );
  const [inputMode, setInputMode] = useState<InputMode>(
    initialSettings.inputMode,
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    initialSettings.difficulty,
  );
  const [questionCount, setQuestionCount] = useState<number>(
    initialSettings.questionCount,
  );

  const rollRandomName = () => {
    const adj =
      EXPLORER_ADJECTIVES[
        Math.floor(Math.random() * EXPLORER_ADJECTIVES.length)
      ];
    const noun =
      EXPLORER_NOUNS[Math.floor(Math.random() * EXPLORER_NOUNS.length)];
    const num = Math.floor(10 + Math.random() * 89);
    setPlayerName(`${adj}${noun}${num}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = playerName.trim() || 'EmeraldVoyager';
    if (!playerName.trim()) setPlayerName(finalName);
    await onStartGame({
      playerName: finalName,
      category,
      inputMode,
      difficulty,
      questionCount,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-8 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800 shadow-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{totalCountries} Sovereign Nations · Local SVG Flags · Live Leaderboard</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-emerald-950 sm:text-5xl">
          Explore the world with{' '}
          <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
            Geotrivia
          </span>
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-emerald-900/75 sm:text-base">
          Guess flags, capitals, populations, currencies, and regions by choosing
          visual cards or typing answers with smart fuzzy matching.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Main Quick-Start Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-3xl border border-emerald-900/10 bg-white/95 p-5 sm:p-7 shadow-xl shadow-emerald-950/[0.06]"
        >
          {/* Player Name */}
          <div className="mb-6">
            <label
              htmlFor="player-name"
              className="mb-2 block text-xs font-bold uppercase tracking-wider text-emerald-800/80"
            >
              Explorer Name
            </label>
            <div className="flex gap-2">
              <input
                id="player-name"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Your name (e.g. AtlasScout)"
                maxLength={32}
                required
                minLength={2}
                className="w-full rounded-xl border border-emerald-900/15 bg-emerald-50/40 px-4 py-3 text-base font-semibold text-emerald-950 placeholder:font-normal placeholder:text-emerald-900/40 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15 transition"
              />
              <button
                type="button"
                onClick={rollRandomName}
                title="Generate random explorer name"
                className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
              >
                <Dices className="h-4 w-4" />
                <span className="hidden sm:inline">Random</span>
              </button>
            </div>
          </div>

          {/* Category Grid */}
          <div className="mb-6">
            <span className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-emerald-800/80">
              1. Choose Topic
            </span>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-900/15'
                        : 'border-emerald-900/10 bg-emerald-50/35 text-emerald-950 hover:border-emerald-500/40 hover:bg-emerald-50'
                    }`}
                  >
                    <div
                      className={`mb-2 flex h-8 w-8 items-center justify-center rounded-lg ${
                        selected
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-600/10 text-emerald-700'
                      }`}
                    >
                      {cat.icon}
                    </div>
                    <span className="text-sm font-bold leading-tight">
                      {cat.label}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] leading-tight ${
                        selected ? 'text-emerald-100' : 'text-emerald-900/60'
                      }`}
                    >
                      {cat.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Input Style */}
          <div className="mb-6">
            <span className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-emerald-800/80">
              2. How You Answer
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {INPUT_MODES.map((m) => {
                const selected = inputMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setInputMode(m.id)}
                    className={`flex flex-col items-center rounded-2xl border px-3 py-3 text-center transition-all cursor-pointer ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30'
                        : 'border-emerald-900/10 bg-white text-emerald-900/80 hover:border-emerald-500/35 hover:bg-emerald-50/40'
                    }`}
                  >
                    <div
                      className={`mb-1.5 ${
                        selected ? 'text-emerald-600' : 'text-emerald-700/60'
                      }`}
                    >
                      {m.icon}
                    </div>
                    <span className="text-xs sm:text-sm font-bold">{m.label}</span>
                    <span className="mt-0.5 text-[11px] text-emerald-800/65">
                      {m.sublabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Difficulty & Length */}
          <div className="mb-6 grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-emerald-800/80">
                Difficulty
              </span>
              <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-emerald-950/[0.04] p-1">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDifficulty(d.id)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                      difficulty === d.id
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-emerald-900/75 hover:text-emerald-950'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-emerald-800/80">
                Questions per Round
              </span>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-emerald-950/[0.04] p-1">
                {[5, 10, 15].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`rounded-lg py-1.5 text-xs font-semibold tabular-nums transition cursor-pointer ${
                      questionCount === cnt
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-emerald-900/75 hover:text-emerald-950'
                    }`}
                  >
                    {cnt} Qs
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={starting}
            className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-emerald-700/25 hover:from-emerald-500 hover:to-teal-500 active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>{starting ? 'Preparing Round...' : 'Start Geotrivia Round'}</span>
          </button>
        </form>

        {/* Right Sidebar: Top Explorers + Pro Tips */}
        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-3xl border border-emerald-900/10 bg-white/95 p-5 shadow-lg shadow-emerald-950/[0.04]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-emerald-600" />
                <h2 className="text-base font-bold text-emerald-950">
                  Top Explorers
                </h2>
              </div>
              <button
                type="button"
                onClick={onViewLeaderboard}
                className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
              >
                <span>All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {topScores.length === 0 ? (
              <div className="rounded-2xl bg-emerald-50/70 p-4 text-center text-xs text-emerald-800/75">
                No completed games yet. Play a round to claim the #1 spot!
              </div>
            ) : (
              <ul className="space-y-2">
                {topScores.slice(0, 6).map((entry) => (
                  <li
                    key={entry.sessionId}
                    className="flex items-center justify-between rounded-xl border border-emerald-900/[0.06] bg-emerald-50/40 px-3 py-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-extrabold tabular-nums ${
                          entry.rank === 1
                            ? 'bg-amber-400 text-amber-950'
                            : entry.rank === 2
                              ? 'bg-slate-300 text-slate-800'
                              : entry.rank === 3
                                ? 'bg-amber-600/80 text-white'
                                : 'bg-emerald-900/10 text-emerald-800'
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-emerald-950">
                          {entry.playerName}
                        </p>
                        <p className="text-[11px] text-emerald-800/65 capitalize">
                          {entry.category} · {entry.accuracyPct}% acc
                        </p>
                      </div>
                    </div>
                    <span className="ml-2 text-sm font-extrabold text-emerald-700 tabular-nums">
                      {entry.score}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-3xl border border-emerald-700/15 bg-gradient-to-br from-emerald-900 to-teal-950 p-5 text-emerald-50 shadow-lg">
            <h3 className="text-sm font-bold text-emerald-200">
              Scoring & Shortcuts
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-emerald-100/85 leading-relaxed">
              <li>
                <strong className="text-white">Population Shorthand:</strong>{' '}
                Type <code className="rounded bg-white/10 px-1 py-0.5">68M</code>,{' '}
                <code className="rounded bg-white/10 px-1 py-0.5">1.45B</code>, or{' '}
                <code className="rounded bg-white/10 px-1 py-0.5">520K</code>. Within ±45% earns points!
              </li>
              <li>
                <strong className="text-white">Fuzzy Spelling:</strong> Accents and minor typos (e.g. <em>Brasilia</em>) are accepted automatically.
              </li>
              <li>
                <strong className="text-white">Keyboard Play:</strong> Press{' '}
                <code className="rounded bg-white/10 px-1 py-0.5">1–4</code> for choices and{' '}
                <code className="rounded bg-white/10 px-1 py-0.5">Enter</code> to submit or continue.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
