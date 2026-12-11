export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

export function isFuzzyTextMatch(
  userInput: string,
  acceptedAnswers: string[],
): boolean {
  const normalizedInput = normalizeText(userInput);
  if (!normalizedInput) return false;

  for (const candidate of acceptedAnswers) {
    const normalizedCandidate = normalizeText(candidate);
    if (!normalizedCandidate) continue;
    if (normalizedInput === normalizedCandidate) return true;

    const maxLen = Math.max(normalizedInput.length, normalizedCandidate.length);
    const allowedDistance = maxLen >= 9 ? 2 : maxLen >= 5 ? 1 : 0;
    if (
      allowedDistance > 0 &&
      levenshteinDistance(normalizedInput, normalizedCandidate) <= allowedDistance
    ) {
      return true;
    }
  }
  return false;
}

export function parsePopulationInput(raw: string): number | null {
  const cleaned = raw.trim().toLowerCase().replace(/,/g, '').replace(/_/g, '');
  if (!cleaned) return null;

  const match = cleaned.match(
    /^([0-9]+(?:\.[0-9]+)?)\s*(b|bn|billion|m|mn|mi|mil|million|k|thousand)?$/,
  );
  if (!match) return null;

  const value = parseFloat(match[1]);
  if (!Number.isFinite(value) || value <= 0) return null;

  const unit = match[2];
  if (!unit) return Math.round(value);
  if (unit.startsWith('b')) return Math.round(value * 1_000_000_000);
  if (unit.startsWith('m')) return Math.round(value * 1_000_000);
  if (unit === 'k' || unit.startsWith('t')) return Math.round(value * 1_000);
  return Math.round(value);
}

export interface PopulationEvaluation {
  parsedGuess: number | null;
  relativeError: number | null;
  isCorrect: boolean;
  accuracyScore: number;
  feedbackLabel: string;
}

export function evaluatePopulationGuess(
  rawInput: string,
  actualPopulation: number,
): PopulationEvaluation {
  const parsedGuess = parsePopulationInput(rawInput);
  if (parsedGuess === null) {
    return {
      parsedGuess: null,
      relativeError: null,
      isCorrect: false,
      accuracyScore: 0,
      feedbackLabel: 'Could not parse a number (try e.g. 68M or 68,000,000)',
    };
  }

  const relativeError = Math.abs(parsedGuess - actualPopulation) / actualPopulation;
  const pctOff = Math.round(relativeError * 100);
  const direction = parsedGuess > actualPopulation ? 'high' : 'low';

  if (relativeError <= 0.1) {
    return {
      parsedGuess,
      relativeError,
      isCorrect: true,
      accuracyScore: 100,
      feedbackLabel: `Bullseye! Within ${pctOff}% of the actual population.`,
    };
  }
  if (relativeError <= 0.25) {
    return {
      parsedGuess,
      relativeError,
      isCorrect: true,
      accuracyScore: 80,
      feedbackLabel: `Great estimate! Only ${pctOff}% ${direction}.`,
    };
  }
  if (relativeError <= 0.45) {
    return {
      parsedGuess,
      relativeError,
      isCorrect: true,
      accuracyScore: 55,
      feedbackLabel: `Close enough! ${pctOff}% ${direction}.`,
    };
  }

  return {
    parsedGuess,
    relativeError,
    isCorrect: false,
    accuracyScore: 0,
    feedbackLabel: `Off by ${pctOff}% (too ${direction}).`,
  };
}

export function formatPopulationCompact(pop: number): string {
  if (pop >= 1_000_000_000) {
    return `${(pop / 1_000_000_000).toFixed(2).replace(/\.00$/, '')}B`;
  }
  if (pop >= 1_000_000) {
    return `${(pop / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (pop >= 1_000) {
    return `${Math.round(pop / 1_000)}K`;
  }
  return pop.toLocaleString('en-US');
}

export function calculatePoints(params: {
  isCorrect: boolean;
  accuracyScore: number;
  inputMode: 'choice' | 'type';
  difficulty: 'easy' | 'medium' | 'hard';
  newStreak: number;
}): number {
  if (!params.isCorrect) return 0;

  const base = 100 * (params.accuracyScore / 100);
  const modeMult = params.inputMode === 'type' ? 1.25 : 1.0;
  const diffMult =
    params.difficulty === 'hard'
      ? 1.5
      : params.difficulty === 'medium'
        ? 1.2
        : 1.0;
  const streakBonus = Math.min((params.newStreak - 1) * 15, 90);

  return Math.round(base * modeMult * diffMult + Math.max(0, streakBonus));
}
