import React from 'react';
import {
  Award,
  Flame,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Flag } from './Flag';
import type { GameSessionDto } from '../types/geotrivia';

interface GameSummaryViewProps {
  session: GameSessionDto;
  onPlayAgain: () => void;
  onChangeMode: () => void;
  onViewLeaderboard: () => void;
  restarting: boolean;
}

function getExplorerRank(accuracyPct: number): {
  title: string;
  subtitle: string;
} {
  if (accuracyPct >= 90) {
    return {
      title: 'Grand Cartographer',
      subtitle: 'Extraordinary command of world geography!',
    };
  }
  if (accuracyPct >= 70) {
    return {
      title: 'Seasoned Navigator',
      subtitle: 'Sharp instincts across continents and capitals.',
    };
  }
  if (accuracyPct >= 50) {
    return {
      title: 'Field Explorer',
      subtitle: 'Solid expedition—ready to push for a new personal best.',
    };
  }
  return {
    title: 'Curious Traveler',
    subtitle: 'Every journey starts with a map—check the Atlas and go again!',
  };
}

export const GameSummaryView: React.FC<GameSummaryViewProps> = ({
  session,
  onPlayAgain,
  onChangeMode,
  onViewLeaderboard,
  restarting,
}) => {
  const accuracyPct = Math.round(
    (session.correctCount / Math.max(1, session.totalQuestions)) * 100,
  );
  const rank = getExplorerRank(accuracyPct);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      {/* Hero Banner */}
      <div className="animate-pop-in overflow-hidden rounded-3xl border border-emerald-700/20 bg-gradient-to-br from-emerald-800 via-emerald-900 to-teal-950 p-6 sm:p-8 text-white shadow-xl shadow-emerald-950/20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-emerald-100">
              <Award className="h-3.5 w-3.5 text-emerald-300" />
              <span>Round Complete · {session.player.name}</span>
            </div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
              {rank.title}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/80">{rank.subtitle}</p>
          </div>

          <div className="flex flex-col items-start sm:items-end">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Final Score
            </span>
            <span className="text-5xl font-extrabold tracking-tight tabular-nums">
              {session.score}
            </span>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Accuracy
            </span>
            <span className="mt-1 block text-2xl font-extrabold tabular-nums">
              {accuracyPct}%
            </span>
            <span className="text-xs text-emerald-200/80 tabular-nums">
              {session.correctCount} of {session.totalQuestions} correct
            </span>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Best Streak
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-2xl font-extrabold tabular-nums">
              <Flame className="h-5 w-5 text-amber-300 fill-amber-300" />
              {session.bestStreak}
            </span>
            <span className="text-xs text-emerald-200/80">in a row</span>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5 backdrop-blur-xs">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-200">
              Mode
            </span>
            <span className="mt-1 block text-lg sm:text-xl font-extrabold capitalize">
              {session.category === 'all' ? 'World Tour' : session.category}
            </span>
            <span className="text-xs text-emerald-200/80 capitalize">
              {session.inputMode} · {session.difficulty}
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={restarting}
            onClick={onPlayAgain}
            className="flex flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-extrabold text-emerald-950 hover:bg-emerald-300 disabled:opacity-60 transition cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{restarting ? 'Starting...' : 'Play Again'}</span>
          </button>

          <button
            type="button"
            onClick={onChangeMode}
            className="flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white hover:bg-white/25 transition cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Change Mode</span>
          </button>

          <button
            type="button"
            onClick={onViewLeaderboard}
            className="flex items-center justify-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white hover:bg-white/25 transition cursor-pointer"
          >
            <Trophy className="h-4 w-4" />
            <span>Leaderboard</span>
          </button>
        </div>
      </div>

      {/* Question Breakdown */}
      <div className="mt-6 rounded-3xl border border-emerald-900/10 bg-white/95 p-5 sm:p-6 shadow-lg shadow-emerald-950/[0.04]">
        <h2 className="mb-4 text-base font-extrabold text-emerald-950">
          Expedition Log
        </h2>
        <div className="divide-y divide-emerald-900/[0.08]">
          {session.questions.map((q) => (
            <div
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-3 min-w-0">
                {q.countryDetails?.iso2 && (
                  <Flag
                    iso2={q.countryDetails.iso2}
                    size="sm"
                    alt={q.countryDetails.name}
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                      {q.category}
                    </span>
                    <p className="truncate text-sm font-bold text-emerald-950">
                      {q.countryDetails?.name || q.promptText}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-emerald-900/70">
                    Answer:{' '}
                    <strong className="text-emerald-950">
                      {q.correctAnswerDisplay}
                    </strong>
                    {q.userAnswer && !q.isCorrect && (
                      <span className="ml-2 text-rose-600">
                        (You entered: {q.userAnswer})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-xs font-extrabold text-emerald-800 tabular-nums">
                  +{q.pointsAwarded}
                </span>
                {q.isCorrect ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-rose-500" />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
