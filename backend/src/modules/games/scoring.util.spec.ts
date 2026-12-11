import {
  calculatePoints,
  evaluatePopulationGuess,
  formatPopulationCompact,
  isFuzzyTextMatch,
  normalizeText,
  parsePopulationInput,
} from './scoring.util';

describe('ScoringUtil', () => {
  it('normalizes accents, punctuation, and casing', () => {
    expect(normalizeText('Brasília')).toBe('brasilia');
    expect(normalizeText('Washington, D.C.')).toBe('washington d c');
    expect(normalizeText('  São   Tomé  ')).toBe('sao tome');
  });

  it('supports accent-insensitive and small-typo fuzzy matches', () => {
    expect(isFuzzyTextMatch('Brasilia', ['Brasília'])).toBe(true);
    expect(isFuzzyTextMatch('Reikjavik', ['Reykjavík'])).toBe(true);
    expect(isFuzzyTextMatch('USA', ['United States', 'USA'])).toBe(true);
    expect(isFuzzyTextMatch('Mars', ['Brazil', 'Brasil'])).toBe(false);
  });

  it('parses human-friendly population shorthand', () => {
    expect(parsePopulationInput('212M')).toBe(212_000_000);
    expect(parsePopulationInput('1.45B')).toBe(1_450_000_000);
    expect(parsePopulationInput('450k')).toBe(450_000);
    expect(parsePopulationInput('68,400,000')).toBe(68_400_000);
    expect(parsePopulationInput('340 million')).toBe(340_000_000);
    expect(parsePopulationInput('abc')).toBeNull();
  });

  it('scores population guesses by proximity bands', () => {
    const bullseye = evaluatePopulationGuess('210M', 212_000_000);
    expect(bullseye.isCorrect).toBe(true);
    expect(bullseye.accuracyScore).toBe(100);

    const close = evaluatePopulationGuess('250M', 212_000_000);
    expect(close.isCorrect).toBe(true);
    expect(close.accuracyScore).toBe(80);

    const far = evaluatePopulationGuess('50M', 212_000_000);
    expect(far.isCorrect).toBe(false);
    expect(far.accuracyScore).toBe(0);
  });

  it('formats compact populations cleanly', () => {
    expect(formatPopulationCompact(1_450_000_000)).toBe('1.45B');
    expect(formatPopulationCompact(68_400_000)).toBe('68.4M');
    expect(formatPopulationCompact(527_000)).toBe('527K');
  });

  it('calculates points with mode, difficulty, and streak multipliers', () => {
    const choiceEasy = calculatePoints({
      isCorrect: true,
      accuracyScore: 100,
      inputMode: 'choice',
      difficulty: 'easy',
      newStreak: 1,
    });
    const typeHardStreak = calculatePoints({
      isCorrect: true,
      accuracyScore: 100,
      inputMode: 'type',
      difficulty: 'hard',
      newStreak: 4,
    });
    expect(choiceEasy).toBe(100);
    expect(typeHardStreak).toBeGreaterThan(choiceEasy);
    expect(
      calculatePoints({
        isCorrect: false,
        accuracyScore: 0,
        inputMode: 'type',
        difficulty: 'hard',
        newStreak: 0,
      }),
    ).toBe(0);
  });
});
