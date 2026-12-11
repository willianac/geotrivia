import React from 'react';
import { Compass, Globe2, Trophy, BookOpen, User } from 'lucide-react';
import type { PlayerSummary } from '../types/geotrivia';

export type NavTab = 'play' | 'leaderboard' | 'atlas';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  player: PlayerSummary | null;
  inGame: boolean;
  totalCountries: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  player,
  inGame,
  totalCountries,
}) => {
  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'play', label: 'Play', icon: <Compass className="w-4 h-4" /> },
    { id: 'leaderboard', label: 'Leaderboard', icon: <Trophy className="w-4 h-4" /> },
    { id: 'atlas', label: `Atlas (${totalCountries})`, icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectTab('play')}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-900/15 transition-transform group-hover:scale-105">
            <Globe2 className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-emerald-950 leading-none">
              Geo<span className="text-emerald-600">trivia</span>
            </span>
            <span className="mt-0.5 block text-[11px] font-medium text-emerald-700/80">
              World Geography Challenge
            </span>
          </div>
        </button>

        <nav className="flex items-center gap-1 rounded-xl bg-emerald-950/[0.04] p-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-900/15'
                    : 'text-emerald-900/75 hover:bg-emerald-900/[0.06] hover:text-emerald-950'
                }`}
              >
                {item.icon}
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {player ? (
            <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1.5 text-xs font-semibold text-emerald-900">
              <User className="h-3.5 w-3.5 text-emerald-600" />
              <span>{player.name}</span>
              {player.bestScore > 0 && (
                <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 text-[11px] font-bold text-emerald-800 tabular-nums">
                  Best {player.bestScore}
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs font-medium text-emerald-800/60">
              {inGame ? 'Game in progress' : 'Ready to explore'}
            </span>
          )}
        </div>
      </div>
    </header>
  );
};
