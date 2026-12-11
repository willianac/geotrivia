import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Country } from '../../database/entities/country.entity';
import { Player } from '../../database/entities/player.entity';
import {
  DifficultyLevel,
  GameCategory,
  GameSession,
  InputMode,
} from '../../database/entities/game-session.entity';
import {
  GameQuestion,
  QuestionCategory,
  QuestionOption,
  QuestionPromptType,
} from '../../database/entities/game-question.entity';
import { PlayersService } from '../players/players.service';
import { CreateGameDto } from './dto/create-game.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';
import {
  calculatePoints,
  evaluatePopulationGuess,
  formatPopulationCompact,
  isFuzzyTextMatch,
} from './scoring.util';

const ALL_REGIONS = ['Africa', 'Americas', 'Asia', 'Europe', 'Oceania'];
const ALL_CATEGORIES: QuestionCategory[] = [
  'flag',
  'capital',
  'population',
  'currency',
  'region',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

@Injectable()
export class GamesService {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
    @InjectRepository(GameSession)
    private readonly sessionRepo: Repository<GameSession>,
    @InjectRepository(GameQuestion)
    private readonly questionRepo: Repository<GameQuestion>,
    @InjectRepository(Player)
    private readonly playerRepo: Repository<Player>,
    private readonly playersService: PlayersService,
  ) {}

  async createSession(dto: CreateGameDto) {
    const category: GameCategory = dto.category || 'all';
    const inputMode: InputMode = dto.inputMode || 'mixed';
    const difficulty: DifficultyLevel = dto.difficulty || 'all';
    const questionCount = dto.questionCount || 10;

    const player = await this.playersService.upsertByName(dto.playerName);
    const allCountries = await this.countryRepo.find();
    if (allCountries.length < 4) {
      throw new BadRequestException('Country dataset is not ready');
    }

    const pool = this.filterByDifficulty(allCountries, difficulty);
    const chosenCountries = shuffle(pool).slice(
      0,
      Math.min(questionCount, pool.length),
    );

    const session = this.sessionRepo.create({
      playerId: player.id,
      player,
      category,
      inputMode,
      difficulty,
      totalQuestions: chosenCountries.length,
      answeredCount: 0,
      correctCount: 0,
      score: 0,
      currentStreak: 0,
      bestStreak: 0,
      status: 'active',
      completedAt: null,
    });
    const savedSession = await this.sessionRepo.save(session);

    const questionsToSave: GameQuestion[] = chosenCountries.map(
      (target, idx) => {
        const qCategory = this.pickQuestionCategory(category, idx);
        const qMode = this.pickQuestionInputMode(inputMode, idx);
        return this.buildQuestion({
          sessionId: savedSession.id,
          questionIndex: idx,
          target,
          allCountries,
          category: qCategory,
          inputMode: qMode,
        });
      },
    );

    const savedQuestions = await this.questionRepo.save(questionsToSave);
    savedSession.questions = savedQuestions;

    return this.serializeSession(savedSession);
  }

  async getSession(sessionId: string) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId },
      relations: ['player', 'questions', 'questions.country'],
    });
    if (!session) {
      throw new NotFoundException(`Game session ${sessionId} not found`);
    }
    session.questions.sort((a, b) => a.questionIndex - b.questionIndex);
    return this.serializeSession(session);
  }

  async submitAnswer(sessionId: string, dto: SubmitAnswerDto) {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId },
      relations: ['player', 'questions', 'questions.country'],
    });
    if (!session) {
      throw new NotFoundException(`Game session ${sessionId} not found`);
    }

    const question = session.questions.find((q) => q.id === dto.questionId);
    if (!question) {
      throw new NotFoundException(`Question ${dto.questionId} not found`);
    }
    if (question.answered) {
      throw new BadRequestException('This question has already been answered');
    }

    const evaluation = this.evaluateAnswer(question, dto.answer);

    question.answered = true;
    question.userAnswer = dto.answer.trim();
    question.isCorrect = evaluation.isCorrect;
    question.accuracyScore = evaluation.accuracyScore;

    const newStreak = evaluation.isCorrect ? session.currentStreak + 1 : 0;
    const pointsAwarded = calculatePoints({
      isCorrect: evaluation.isCorrect,
      accuracyScore: evaluation.accuracyScore,
      inputMode: question.inputMode,
      difficulty: question.country.difficulty,
      newStreak,
    });
    question.pointsAwarded = pointsAwarded;
    await this.questionRepo.save(question);

    session.answeredCount += 1;
    if (evaluation.isCorrect) {
      session.correctCount += 1;
    }
    session.currentStreak = newStreak;
    session.bestStreak = Math.max(session.bestStreak, newStreak);
    session.score += pointsAwarded;

    const isCompleted = session.answeredCount >= session.totalQuestions;
    if (isCompleted) {
      session.status = 'completed';
      session.completedAt = new Date().toISOString();
    }
    await this.sessionRepo.save(session);

    if (isCompleted) {
      const player = await this.playerRepo.findOne({
        where: { id: session.playerId },
      });
      if (player) {
        player.gamesPlayed += 1;
        player.totalScore += session.score;
        player.bestScore = Math.max(player.bestScore, session.score);
        player.bestStreak = Math.max(player.bestStreak, session.bestStreak);
        await this.playerRepo.save(player);
      }
    }

    session.questions.sort((a, b) => a.questionIndex - b.questionIndex);
    const serializedQuestion = this.serializeQuestion(question, evaluation.feedbackLabel);

    return {
      result: {
        questionId: question.id,
        isCorrect: question.isCorrect,
        accuracyScore: question.accuracyScore,
        pointsAwarded: question.pointsAwarded,
        feedbackLabel: evaluation.feedbackLabel,
        correctOptionId: question.correctOptionId,
        correctAnswerDisplay: this.getCorrectAnswerDisplay(question),
        countryDetails: this.serializeCountryDetails(question.country),
      },
      question: serializedQuestion,
      session: {
        id: session.id,
        status: session.status,
        score: session.score,
        answeredCount: session.answeredCount,
        correctCount: session.correctCount,
        totalQuestions: session.totalQuestions,
        currentStreak: session.currentStreak,
        bestStreak: session.bestStreak,
        completedAt: session.completedAt,
      },
    };
  }

  private filterByDifficulty(
    allCountries: Country[],
    difficulty: DifficultyLevel,
  ): Country[] {
    if (difficulty === 'all') return allCountries;
    if (difficulty === 'easy') {
      return allCountries.filter((c) => c.difficulty === 'easy');
    }
    if (difficulty === 'medium') {
      return allCountries.filter(
        (c) => c.difficulty === 'easy' || c.difficulty === 'medium',
      );
    }
    // hard: emphasize hard + medium
    const hardOnly = allCountries.filter((c) => c.difficulty === 'hard');
    return hardOnly.length >= 20 ? hardOnly : allCountries;
  }

  private pickQuestionCategory(
    selected: GameCategory,
    index: number,
  ): QuestionCategory {
    if (selected !== 'all') return selected;
    // Prioritize core categories (flag, capital, population) + sprinkle currency & region
    const rotation: QuestionCategory[] = [
      'flag',
      'capital',
      'population',
      'flag',
      'capital',
      'currency',
      'population',
      'flag',
      'region',
      'capital',
    ];
    return rotation[index % rotation.length] || ALL_CATEGORIES[index % ALL_CATEGORIES.length];
  }

  private pickQuestionInputMode(
    selected: InputMode,
    index: number,
  ): 'choice' | 'type' {
    if (selected === 'choice' || selected === 'type') return selected;
    return index % 2 === 0 ? 'choice' : 'type';
  }

  private buildQuestion(params: {
    sessionId: string;
    questionIndex: number;
    target: Country;
    allCountries: Country[];
    category: QuestionCategory;
    inputMode: 'choice' | 'type';
  }): GameQuestion {
    const { sessionId, questionIndex, allCountries, category, inputMode } =
      params;
    let target = params.target;
    let promptType: QuestionPromptType;
    let promptText: string;
    let options: QuestionOption[] | null = null;
    let correctOptionId: string | null = null;

    const distractors = this.pickDistractors(target, allCountries, 3);

    if (category === 'flag') {
      if (inputMode === 'type') {
        promptType = 'flag-to-name-type';
        promptText = 'Which country does this flag belong to?';
      } else if (questionIndex % 3 !== 2) {
        promptType = 'name-to-flag-image';
        promptText = `Select the flag of ${target.name}`;
        options = shuffle([target, ...distractors]).map((c) => ({
          id: c.iso2,
          label: `Flag option`,
          flagIso2: c.iso2,
        }));
        correctOptionId = target.iso2;
      } else {
        promptType = 'flag-to-name-choice';
        promptText = 'Which country does this flag represent?';
        options = shuffle([target, ...distractors]).map((c) => ({
          id: c.iso2,
          label: c.name,
          sublabel: c.region,
        }));
        correctOptionId = target.iso2;
      }
    } else if (category === 'capital') {
      if (inputMode === 'type') {
        promptType = 'capital-type';
        promptText = `What is the capital city of ${target.name}?`;
      } else {
        promptType = 'capital-choice';
        promptText = `Choose the capital city of ${target.name}`;
        options = shuffle([target, ...distractors]).map((c) => ({
          id: c.iso2,
          label: c.capital,
        }));
        correctOptionId = target.iso2;
      }
    } else if (category === 'population') {
      if (inputMode === 'type') {
        promptType = 'population-type';
        promptText = `Estimate the population of ${target.name}`;
      } else if (questionIndex % 2 === 0) {
        promptType = 'population-highest-image';
        promptText = 'Which of these countries has the highest population?';
        const quartet = this.pickDistinctPopulationQuartet(target, allCountries);
        const highest = quartet.reduce((best, cur) =>
          cur.population > best.population ? cur : best,
        );
        target = highest;
        options = shuffle(quartet).map((c) => ({
          id: c.iso2,
          label: c.name,
          sublabel: c.region,
          flagIso2: c.iso2,
        }));
        correctOptionId = highest.iso2;
      } else {
        promptType = 'population-choice';
        promptText = `What is the approximate population of ${target.name}?`;
        const popOptions = this.buildPopulationOptions(target.population);
        options = popOptions.options;
        correctOptionId = popOptions.correctId;
      }
    } else if (category === 'currency') {
      if (inputMode === 'type') {
        promptType = 'currency-type';
        promptText = `What currency is used in ${target.name}?`;
      } else {
        promptType = 'currency-choice';
        promptText = `Choose the official currency of ${target.name}`;
        const uniqueCurrencyDistractors = this.pickUniqueCurrencyDistractors(
          target,
          allCountries,
          3,
        );
        options = shuffle([target, ...uniqueCurrencyDistractors]).map((c) => ({
          id: c.currencyCode,
          label: c.currencyName,
          sublabel: `${c.currencyCode} · ${c.currencySymbol}`,
        }));
        correctOptionId = target.currencyCode;
      }
    } else {
      // region
      if (inputMode === 'type') {
        promptType = 'region-type';
        promptText = `Which continent or region is ${target.name} in?`;
      } else {
        promptType = 'region-choice';
        promptText = `Which region is ${target.name} located in?`;
        const otherRegions = shuffle(
          ALL_REGIONS.filter((r) => r !== target.region),
        ).slice(0, 3);
        options = shuffle([target.region, ...otherRegions]).map((r) => ({
          id: r.toLowerCase(),
          label: r,
        }));
        correctOptionId = target.region.toLowerCase();
      }
    }

    return this.questionRepo.create({
      sessionId,
      questionIndex,
      countryId: target.id,
      country: target,
      category,
      inputMode,
      promptType,
      promptText,
      options,
      correctOptionId,
      userAnswer: null,
      answered: false,
      isCorrect: null,
      accuracyScore: 0,
      pointsAwarded: 0,
    });
  }

  private pickDistractors(
    target: Country,
    allCountries: Country[],
    count: number,
  ): Country[] {
    const sameRegion = shuffle(
      allCountries.filter(
        (c) => c.id !== target.id && c.region === target.region,
      ),
    );
    const otherRegions = shuffle(
      allCountries.filter(
        (c) => c.id !== target.id && c.region !== target.region,
      ),
    );
    // Mix 1-2 from same region for interesting distractors + others
    const picked = [...sameRegion.slice(0, 2), ...otherRegions].slice(0, count);
    return picked;
  }

  private pickDistinctPopulationQuartet(
    seed: Country,
    allCountries: Country[],
  ): Country[] {
    const result: Country[] = [seed];
    const candidates = shuffle(allCountries.filter((c) => c.id !== seed.id));
    for (const candidate of candidates) {
      if (result.length >= 4) break;
      const farEnough = result.every((r) => {
        const ratio =
          Math.max(r.population, candidate.population) /
          Math.max(1, Math.min(r.population, candidate.population));
        return ratio >= 1.35;
      });
      if (farEnough) {
        result.push(candidate);
      }
    }
    return result;
  }

  private buildPopulationOptions(actual: number): {
    options: QuestionOption[];
    correctId: string;
  } {
    const multipliers = shuffle([0.22, 0.45, 2.1, 3.8, 0.12, 5.2]);
    const values = new Set<string>([formatPopulationCompact(actual)]);
    const rawOptions: Array<{ id: string; label: string; raw: number }> = [
      {
        id: 'correct',
        label: `~${formatPopulationCompact(actual)}`,
        raw: actual,
      },
    ];

    let idx = 0;
    for (const mult of multipliers) {
      if (rawOptions.length >= 4) break;
      const candidate = Math.max(10_000, Math.round(actual * mult));
      const formatted = formatPopulationCompact(candidate);
      if (!values.has(formatted)) {
        values.add(formatted);
        rawOptions.push({
          id: `opt-${idx++}`,
          label: `~${formatted}`,
          raw: candidate,
        });
      }
    }

    // Sort numerically for crisp readability
    rawOptions.sort((a, b) => a.raw - b.raw);
    return {
      options: rawOptions.map(({ id, label }) => ({ id, label })),
      correctId: 'correct',
    };
  }

  private pickUniqueCurrencyDistractors(
    target: Country,
    allCountries: Country[],
    count: number,
  ): Country[] {
    const usedCodes = new Set<string>([target.currencyCode]);
    const picked: Country[] = [];
    for (const c of shuffle(allCountries)) {
      if (picked.length >= count) break;
      if (!usedCodes.has(c.currencyCode)) {
        usedCodes.add(c.currencyCode);
        picked.push(c);
      }
    }
    return picked;
  }

  private evaluateAnswer(
    question: GameQuestion,
    rawAnswer: string,
  ): { isCorrect: boolean; accuracyScore: number; feedbackLabel: string } {
    const answer = rawAnswer.trim();
    const country = question.country;

    if (question.inputMode === 'choice') {
      const isCorrect =
        answer.toLowerCase() === (question.correctOptionId || '').toLowerCase();
      return {
        isCorrect,
        accuracyScore: isCorrect ? 100 : 0,
        feedbackLabel: isCorrect
          ? 'Spot on!'
          : `Correct answer: ${this.getCorrectAnswerDisplay(question)}`,
      };
    }

    // Type answer evaluation
    if (question.category === 'flag') {
      const accepted = [country.name, ...(country.aliases || [])];
      const isCorrect = isFuzzyTextMatch(answer, accepted);
      return {
        isCorrect,
        accuracyScore: isCorrect ? 100 : 0,
        feedbackLabel: isCorrect
          ? `Correct! That's the flag of ${country.name}.`
          : `It was ${country.name}.`,
      };
    }

    if (question.category === 'capital') {
      const accepted = [country.capital, ...(country.capitalAliases || [])];
      const isCorrect = isFuzzyTextMatch(answer, accepted);
      return {
        isCorrect,
        accuracyScore: isCorrect ? 100 : 0,
        feedbackLabel: isCorrect
          ? `Correct! ${country.capital} is the capital of ${country.name}.`
          : `The capital of ${country.name} is ${country.capital}.`,
      };
    }

    if (question.category === 'population') {
      const popEval = evaluatePopulationGuess(answer, country.population);
      return {
        isCorrect: popEval.isCorrect,
        accuracyScore: popEval.accuracyScore,
        feedbackLabel: popEval.feedbackLabel,
      };
    }

    if (question.category === 'currency') {
      // Accept full currency name, last word (e.g. "Yen", "Euro", "Real"), or 3-letter ISO code
      const nameParts = country.currencyName.split(' ');
      const shortWord = nameParts[nameParts.length - 1];
      const accepted = [
        country.currencyName,
        country.currencyCode,
        `${country.currencyName} (${country.currencyCode})`,
      ];
      if (shortWord && shortWord.length >= 3 && !['dollar', 'peso', 'pound', 'franc', 'rupee', 'dinar', 'shilling', 'riyal', 'krone', 'krona', 'leu'].includes(shortWord.toLowerCase())) {
        accepted.push(shortWord);
      } else if (shortWord && country.currencyName.toLowerCase() === shortWord.toLowerCase()) {
        accepted.push(shortWord);
      }
      const isCorrect = isFuzzyTextMatch(answer, accepted);
      return {
        isCorrect,
        accuracyScore: isCorrect ? 100 : 0,
        feedbackLabel: isCorrect
          ? `Correct! ${country.name} uses the ${country.currencyName} (${country.currencyCode}).`
          : `${country.name} uses the ${country.currencyName} (${country.currencyCode}).`,
      };
    }

    // region
    const accepted = [country.region, country.subregion];
    if (country.region === 'Americas') {
      accepted.push('North America', 'South America', 'Central America', 'Latin America');
    }
    const isCorrect = isFuzzyTextMatch(answer, accepted);
    return {
      isCorrect,
      accuracyScore: isCorrect ? 100 : 0,
      feedbackLabel: isCorrect
        ? `Correct! ${country.name} is in ${country.subregion}, ${country.region}.`
        : `${country.name} is in ${country.region} (${country.subregion}).`,
    };
  }

  private getCorrectAnswerDisplay(question: GameQuestion): string {
    const c = question.country;
    switch (question.promptType) {
      case 'flag-to-name-type':
      case 'flag-to-name-choice':
      case 'name-to-flag-image':
        return c.name;
      case 'capital-type':
      case 'capital-choice':
        return c.capital;
      case 'population-highest-image':
        return `${c.name} (${formatPopulationCompact(c.population)})`;
      case 'population-type':
      case 'population-choice':
        return `${c.population.toLocaleString('en-US')} (~${formatPopulationCompact(c.population)})`;
      case 'currency-type':
      case 'currency-choice':
        return `${c.currencyName} (${c.currencyCode} · ${c.currencySymbol})`;
      case 'region-type':
      case 'region-choice':
        return `${c.region} (${c.subregion})`;
    }
  }

  private buildHint(question: GameQuestion): string {
    const c = question.country;
    switch (question.category) {
      case 'flag':
        return question.promptType === 'name-to-flag-image'
          ? `Located in ${c.subregion}, ${c.region} · Capital: ${c.capital}`
          : `Located in ${c.subregion}, ${c.region} · Starts with "${c.name[0]}"`;
      case 'capital':
        return `Starts with "${c.capital[0]}" · Located in ${c.subregion}`;
      case 'population':
        return question.promptType === 'population-highest-image'
          ? `Think about total land size & major metro hubs across these 4 nations.`
          : `Region: ${c.subregion} · Area: ${c.areaKm2.toLocaleString('en-US')} km²`;
      case 'currency':
        return `Symbol: ${c.currencySymbol} · Region: ${c.subregion}`;
      case 'region':
        return `Capital: ${c.capital} · Languages: ${c.languages}`;
    }
  }

  private serializeCountryDetails(c: Country) {
    return {
      iso2: c.iso2,
      name: c.name,
      capital: c.capital,
      population: c.population,
      populationFormatted: formatPopulationCompact(c.population),
      region: c.region,
      subregion: c.subregion,
      currencyName: c.currencyName,
      currencyCode: c.currencyCode,
      currencySymbol: c.currencySymbol,
      areaKm2: c.areaKm2,
      languages: c.languages,
      funFact: c.funFact,
      difficulty: c.difficulty,
    };
  }

  private serializeQuestion(q: GameQuestion, feedbackLabel?: string) {
    const hideCountryName =
      q.promptType === 'flag-to-name-type' ||
      q.promptType === 'flag-to-name-choice' ||
      q.promptType === 'population-highest-image';
    const showSubjectFlag =
      q.promptType !== 'name-to-flag-image' &&
      q.promptType !== 'population-highest-image';

    return {
      id: q.id,
      questionIndex: q.questionIndex,
      category: q.category,
      inputMode: q.inputMode,
      promptType: q.promptType,
      promptText: q.promptText,
      subjectName: hideCountryName ? null : q.country.name,
      subjectFlagIso2: showSubjectFlag ? q.country.iso2 : null,
      hint: this.buildHint(q),
      difficulty: q.country.difficulty,
      options: q.options,
      answered: q.answered,
      userAnswer: q.userAnswer,
      isCorrect: q.isCorrect,
      accuracyScore: q.accuracyScore,
      pointsAwarded: q.pointsAwarded,
      ...(q.answered
        ? {
            correctOptionId: q.correctOptionId,
            correctAnswerDisplay: this.getCorrectAnswerDisplay(q),
            feedbackLabel: feedbackLabel || '',
            countryDetails: this.serializeCountryDetails(q.country),
          }
        : {}),
    };
  }

  private serializeSession(session: GameSession) {
    return {
      id: session.id,
      player: {
        id: session.player.id,
        name: session.player.name,
        bestScore: session.player.bestScore,
        gamesPlayed: session.player.gamesPlayed,
      },
      category: session.category,
      inputMode: session.inputMode,
      difficulty: session.difficulty,
      totalQuestions: session.totalQuestions,
      answeredCount: session.answeredCount,
      correctCount: session.correctCount,
      score: session.score,
      currentStreak: session.currentStreak,
      bestStreak: session.bestStreak,
      status: session.status,
      createdAt: session.createdAt,
      completedAt: session.completedAt,
      questions: (session.questions || []).map((q) => this.serializeQuestion(q)),
    };
  }
}
