import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Sparkles } from 'lucide-react';
import { api } from '../api/client';
import { Flag } from './Flag';
import type { CountryRecord } from '../types/geotrivia';

const REGIONS = ['all', 'Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];

function formatPop(pop: number): string {
  if (pop >= 1_000_000_000) return `${(pop / 1_000_000_000).toFixed(2)}B`;
  if (pop >= 1_000_000) return `${(pop / 1_000_000).toFixed(1)}M`;
  if (pop >= 1_000) return `${Math.round(pop / 1_000)}K`;
  return String(pop);
}

export const AtlasView: React.FC = () => {
  const [region, setRegion] = useState('all');
  const [search, setSearch] = useState('');
  const [countries, setCountries] = useState<CountryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const list = await api.getCountries({ region, search: search.trim() });
        setCountries(list);
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [region, search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl sm:text-3xl font-extrabold text-emerald-950">
          <BookOpen className="h-7 w-7 text-emerald-600" />
          <span>World Atlas Study Deck</span>
        </h1>
        <p className="mt-1 text-sm text-emerald-900/70">
          Browse flags, capitals, populations, currencies, and geographic facts before your next round.
        </p>
      </div>

      {/* Search & Region Filter */}
      <div className="mb-6 flex flex-col sm:flex-row gap-3 rounded-2xl border border-emerald-900/10 bg-white/90 p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-emerald-700/60" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country, capital, or currency..."
            className="w-full rounded-xl border border-emerald-900/15 bg-emerald-50/40 py-2 pl-10 pr-4 text-sm font-medium text-emerald-950 placeholder:text-emerald-900/45 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRegion(r)}
              className={`rounded-xl px-3 py-2 text-xs font-bold capitalize transition cursor-pointer ${
                region === r
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-950/[0.04] text-emerald-900/75 hover:bg-emerald-100'
              }`}
            >
              {r === 'all' ? 'All Regions' : r}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center text-sm text-emerald-800/70">
          Loading countries...
        </div>
      ) : countries.length === 0 ? (
        <div className="rounded-3xl border border-emerald-900/10 bg-white/90 p-10 text-center text-sm text-emerald-800/70">
          No countries matched your filter.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {countries.map((c) => (
            <article
              key={c.iso2}
              className="flex flex-col justify-between rounded-2xl border border-emerald-900/10 bg-white/95 p-4 shadow-sm hover:shadow-md hover:border-emerald-500/35 transition"
            >
              <div>
                <div className="flex items-start gap-3">
                  <Flag iso2={c.iso2} size="md" alt={`${c.name} flag`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate text-base font-extrabold text-emerald-950">
                        {c.name}
                      </h2>
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold capitalize text-emerald-800">
                        {c.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-800/70">
                      {c.subregion}, {c.region}
                    </p>
                  </div>
                </div>

                <dl className="mt-3.5 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-emerald-50/70 px-2.5 py-1.5">
                    <dt className="text-[10px] font-bold uppercase text-emerald-800/60">
                      Capital
                    </dt>
                    <dd className="font-bold text-emerald-950 truncate">
                      {c.capital}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 px-2.5 py-1.5">
                    <dt className="text-[10px] font-bold uppercase text-emerald-800/60">
                      Population
                    </dt>
                    <dd className="font-bold text-emerald-950 tabular-nums">
                      {formatPop(c.population)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 px-2.5 py-1.5">
                    <dt className="text-[10px] font-bold uppercase text-emerald-800/60">
                      Currency
                    </dt>
                    <dd className="font-bold text-emerald-950 truncate">
                      {c.currencyCode} · {c.currencySymbol}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-emerald-50/70 px-2.5 py-1.5">
                    <dt className="text-[10px] font-bold uppercase text-emerald-800/60">
                      Area
                    </dt>
                    <dd className="font-bold text-emerald-950 tabular-nums">
                      {c.areaKm2.toLocaleString('en-US')} km²
                    </dd>
                  </div>
                </dl>
              </div>

              <p className="mt-3 flex items-start gap-1.5 border-t border-emerald-900/[0.06] pt-2.5 text-[11px] text-emerald-900/75 leading-relaxed">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                <span>{c.funFact}</span>
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
