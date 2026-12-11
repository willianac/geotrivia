export type GameCategory =
  | 'all'
  | 'flag'
  | 'capital'
  | 'population'
  | 'currency'
  | 'region';

export type InputMode = 'choice' | 'type' | 'mixed';
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'all';

export type QuestionPromptType =
  | 'flag-to-name-type'
  | 'name-to-flag-image'
  | 'flag-to-name-choice'
  | 'capital-type'
  | 'capital-choice'
  | 'population-type'
  | 'population-highest-image'
  | 'population-choice'
  | 'currency-type'
  | 'currency-choice'
  | 'region-type'
  | 'region-choice';

export interface QuestionOption {
  id: string;
  label: string;
  sublabel?: string;
  flagIso2?: string;
}

export interface CountryDetails {
  iso2: string;
  name: string;
  capital: string;
  population: number;
  populationFormatted: string;
  region: string;
  subregion: string;
  currencyName: string;
  currencyCode: string;
  currencySymbol: string;
  areaKm2: number;
  languages: string;
  funFact: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface GameQuestionDto {
  id: string;
  questionIndex: number;
  category: Exclude<GameCategory, 'all'>;
  inputMode: 'choice' | 'type';
  promptType: QuestionPromptType;
  promptText: string;
  subjectName: string | null;
  subjectFlagIso2: string | null;
  hint: string;
  difficulty: 'easy' | 'medium' | 'hard';
  options: QuestionOption[] | null;
  answered: boolean;
  userAnswer: string | null;
  isCorrect: boolean | null;
  accuracyScore: number;
  pointsAwarded: number;
  correctOptionId?: string | null;
  correctAnswerDisplay?: string;
  feedbackLabel?: string;
  countryDetails?: CountryDetails;
}

export interface PlayerSummary {
  id: string;
  name: string;
  bestScore: number;
  gamesPlayed: number;
  totalScore?: number;
  bestStreak?: number;
}

export interface GameSessionDto {
  id: string;
  player: PlayerSummary;
  category: GameCategory;
  inputMode: InputMode;
  difficulty: DifficultyLevel;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  score: number;
  currentStreak: number;
  bestStreak: number;
  status: 'active' | 'completed';
  createdAt: string;
  completedAt: string | null;
  questions: GameQuestionDto[];
}

export interface SubmitAnswerResponse {
  result: {
    questionId: string;
    isCorrect: boolean;
    accuracyScore: number;
    pointsAwarded: number;
    feedbackLabel: string;
    correctOptionId: string | null;
    correctAnswerDisplay: string;
    countryDetails: CountryDetails;
  };
  question: GameQuestionDto;
  session: {
    id: string;
    status: 'active' | 'completed';
    score: number;
    answeredCount: number;
    correctCount: number;
    totalQuestions: number;
    currentStreak: number;
    bestStreak: number;
    completedAt: string | null;
  };
}

export interface LeaderboardEntry {
  rank: number;
  sessionId: string;
  playerId: string;
  playerName: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  accuracyPct: number;
  bestStreak: number;
  category: GameCategory;
  inputMode: InputMode;
  difficulty: DifficultyLevel;
  completedAt: string | null;
}

export interface CountryRecord {
  id: number;
  iso2: string;
  iso3: string;
  name: string;
  capital: string;
  population: number;
  region: string;
  subregion: string;
  currencyName: string;
  currencyCode: string;
  currencySymbol: string;
  areaKm2: number;
  callingCode: string;
  languages: string;
  funFact: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface AutocompleteHints {
  countries: string[];
  capitals: string[];
  currencies: string[];
  regions: string[];
}

export interface GameSettings {
  playerName: string;
  category: GameCategory;
  inputMode: InputMode;
  difficulty: DifficultyLevel;
  questionCount: number;
}
