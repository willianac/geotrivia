import type {
  AutocompleteHints,
  CountryRecord,
  GameSessionDto,
  GameSettings,
  LeaderboardEntry,
  PlayerSummary,
  SubmitAnswerResponse,
} from '../types/geotrivia';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (Array.isArray(err.message)) {
        message = err.message.join(', ');
      } else if (err.message) {
        message = err.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () =>
    request<{ status: string; countriesCount: number }>('/health'),

  upsertPlayer: (name: string) =>
    request<PlayerSummary>('/players', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  createGame: (settings: GameSettings) =>
    request<GameSessionDto>('/games', {
      method: 'POST',
      body: JSON.stringify(settings),
    }),

  getGame: (sessionId: string) =>
    request<GameSessionDto>(`/games/${sessionId}`),

  submitAnswer: (sessionId: string, questionId: string, answer: string) =>
    request<SubmitAnswerResponse>(`/games/${sessionId}/answer`, {
      method: 'POST',
      body: JSON.stringify({ questionId, answer }),
    }),

  getLeaderboard: (filters?: {
    category?: string;
    inputMode?: string;
    difficulty?: string;
    limit?: number;
  }) => {
    const params = new URLSearchParams();
    if (filters?.category && filters.category !== 'all') {
      params.set('category', filters.category);
    }
    if (filters?.inputMode && filters.inputMode !== 'all') {
      params.set('inputMode', filters.inputMode);
    }
    if (filters?.difficulty && filters.difficulty !== 'all') {
      params.set('difficulty', filters.difficulty);
    }
    if (filters?.limit) {
      params.set('limit', String(filters.limit));
    }
    const qs = params.toString();
    return request<LeaderboardEntry[]>(`/leaderboard${qs ? `?${qs}` : ''}`);
  },

  getCountries: (filters?: {
    region?: string;
    difficulty?: string;
    search?: string;
  }) => {
    const params = new URLSearchParams();
    if (filters?.region && filters.region !== 'all') {
      params.set('region', filters.region);
    }
    if (filters?.difficulty && filters.difficulty !== 'all') {
      params.set('difficulty', filters.difficulty);
    }
    if (filters?.search) {
      params.set('search', filters.search);
    }
    const qs = params.toString();
    return request<CountryRecord[]>(`/countries${qs ? `?${qs}` : ''}`);
  },

  getHints: () => request<AutocompleteHints>('/countries/hints'),
};
