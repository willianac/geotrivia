import React, { useEffect, useState } from 'react';
import { Trophy, Flame, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import type { LeaderboardEntry } from '../types/geotrivia';

interface LeaderboardViewProps {
  currentPlayerName?: string;
}

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All Topics' },
  { id: 'flag', label: 'Flags' },
  { id: 'capital', label: 'Capitals' },
  { id: 'population', label: 'Populations' },
  { id: 'currency', label: 'Currencies' },
  { id: 'region', label: 'Regions' },
];

const MODE_FILTERS = [
  { id: 'all', label: 'All Modes' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'choice', label: 'Visual Choice' },
  { id: 'type', label: 'Type Answer' },
];

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  currentPlayerName,
}) => {
  const [category, setCategory] = useState('all');
  const [inputMode, setInputMode] = useState('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await api.getLeaderboard({
        category,
        inputMode,
        limit: 25,
      });
      setEntries(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [category, inputMode]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-emerald-950">
            <Trophy className="h-7 w-7 text-emerald-600" />
            <span>Global Leaderboard</span>
          </h1>
          <p className="mt-1 text-sm text-emerald-900/70">
            Top completed Geotrivia expeditions stored in the database.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="flex items-center gap-1.5 rounded-xl border border-emerald-900/15 bg-white px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white/90 p-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setCategory(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                category === f.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-950/[0.04] text-emerald-900/75 hover:bg-emerald-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MODE_FILTERS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setInputMode(m.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                inputMode === m.id
                  ? 'bg-emerald-900 text-white'
                  : 'bg-emerald-950/[0.04] text-emerald-900/75 hover:bg-emerald-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-3xl border border-emerald-900/10 bg-white/95 shadow-lg shadow-emerald-950/[0.04]">
        {loading ? (
          <div className="p-10 text-center text-sm font-medium text-emerald-800/70">
            Loading top scores...
          </div>
        ) : entries.length === 0 ? (
          <div className="p-10 text-center text-sm font-medium text-emerald-800/70">
            No completed games match these filters yet. Start a round to set the record!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-emerald-900/10 bg-emerald-50/70 text-[11px] font-bold uppercase tracking-wider text-emerald-900/70">
                <tr>
                  <th className="px-4 py-3">Rank</th>
                  <th className="px-4 py-3">Explorer</th>
                  <th className="hidden sm:table-cell px-4 py-3">Topic</th>
                  <th className="hidden md:table-cell px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Accuracy</th>
                  <th className="hidden sm:table-cell px-4 py-3">Streak</th>
                  <th className="px-4 py-3 text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-900/[0.07]">
                {entries.map((row) => {
                  const isMe =
                    currentPlayerName &&
                    row.playerName.toLowerCase() ===
                      currentPlayerName.toLowerCase();
                  return (
                    <tr
                      key={row.sessionId}
                      className={`transition ${
                        isMe
                          ? 'bg-emerald-50/90'
                          : 'hover:bg-emerald-50/40'
                      }`}
                    >
                      <td className="px-4 py-3 font-extrabold tabular-nums">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                            row.rank === 1
                              ? 'bg-amber-400 text-amber-950'
                              : row.rank === 2
                                ? 'bg-slate-300 text-slate-800'
                                : row.rank === 3
                                  ? 'bg-amber-600/85 text-white'
                                  : 'bg-emerald-900/10 text-emerald-900'
                          }`}
                        >
                          {row.rank}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-bold text-emerald-950">
                        {row.playerName}
                        {isMe && (
                          <span className="ml-2 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            You
                          </span>
                        )}
                      </td>
                      <td className="hidden sm:table-cell px-4 py-3 capitalize text-emerald-900/80">
                        {row.category === 'all' ? 'World Tour' : row.category}
                      </td>
                      <td className="hidden md:table-cell px-4 py-3">
                        <span className="rounded-md bg-emerald-950/[0.06] px-2 py-0.5 text-xs font-semibold capitalize text-emerald-900">
                          {row.inputMode}
                        </span>
                      </td>
                      <td className="px-4 py-3 tabular-nums font-semibold text-emerald-900">
                        {row.accuracyPct}%{' '}
                        <span className="text-xs font-normal text-emerald-900/55">
                          ({row.correctCount}/{row.totalQuestions})
                        </span>
                      </td>
                      <td className="hidden sm:table-cell px-4 py-3 tabular-nums font-semibold text-emerald-900">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-amber-500" />
                          {row.bestStreak}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-base font-extrabold text-emerald-700 tabular-nums">
                        {row.score}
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
