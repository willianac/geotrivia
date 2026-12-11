import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Flame,
  Lightbulb,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  LogOut,
  Send,
  Search,
} from 'lucide-react';
import { Flag } from './Flag';
import type {
  AutocompleteHints,
  GameQuestionDto,
  GameSessionDto,
  SubmitAnswerResponse,
} from '../types/geotrivia';

interface GamePlayViewProps {
  session: GameSessionDto;
  hints: AutocompleteHints | null;
  onSubmitAnswer: (
    questionId: string,
    answer: string,
  ) => Promise<SubmitAnswerResponse>;
  onFinishSession: () => void;
  onQuit: () => void;
}

const CATEGORY_LABELS: Record<GameQuestionDto['category'], string> = {
  flag: 'Flag',
  capital: 'Capital',
  population: 'Population',
  currency: 'Currency',
  region: 'Region',
};

export const GamePlayView: React.FC<GamePlayViewProps> = ({
  session,
  hints,
  onSubmitAnswer,
  onFinishSession,
  onQuit,
}) => {
  const firstUnansweredIdx = useMemo(() => {
    const idx = session.questions.findIndex((q) => !q.answered);
    return idx === -1 ? session.questions.length - 1 : idx;
  }, [session.questions]);

  const [currentIdx, setCurrentIdx] = useState(firstUnansweredIdx);
  const [typedValue, setTypedValue] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [autocompleteEnabled, setAutocompleteEnabled] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFeedback, setLastFeedback] = useState<
    SubmitAnswerResponse['result'] | null
  >(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const question = session.questions[currentIdx];
  const isAnswered = question?.answered || false;
  const isLastQuestion = currentIdx >= session.questions.length - 1;

  useEffect(() => {
    setTypedValue('');
    setShowHint(false);
    setError(null);
    if (!question?.answered) {
      setLastFeedback(null);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [currentIdx, question?.id]);

  // Suggestions for typing mode
  const suggestions = useMemo(() => {
    if (!autocompleteEnabled || !hints || !question || question.inputMode !== 'type') {
      return [];
    }
    const q = typedValue.trim().toLowerCase();
    if (q.length < 2) return [];

    let pool: string[] = [];
    if (question.category === 'flag') pool = hints.countries;
    else if (question.category === 'capital') pool = hints.capitals;
    else if (question.category === 'currency') pool = hints.currencies;
    else if (question.category === 'region') pool = hints.regions;
    else return [];

    return pool
      .filter((item) => item.toLowerCase().includes(q))
      .slice(0, 5);
  }, [autocompleteEnabled, hints, question, typedValue]);

  const handleAnswerSubmit = async (answer: string) => {
    if (!question || isAnswered || submitting) return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError(null);
    try {
      const resp = await onSubmitAnswer(question.id, trimmed);
      setLastFeedback(resp.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (isLastQuestion) {
      onFinishSession();
    } else {
      setCurrentIdx((prev) => prev + 1);
    }
  };

  // Keyboard shortcuts: 1-4 for choice options, Enter to advance once answered
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!question) return;
      if (isAnswered && e.key === 'Enter') {
        e.preventDefault();
        handleNext();
        return;
      }
      if (
        !isAnswered &&
        question.inputMode === 'choice' &&
        question.options &&
        ['1', '2', '3', '4'].includes(e.key)
      ) {
        const optionIdx = Number(e.key) - 1;
        const opt = question.options[optionIdx];
        if (opt) {
          e.preventDefault();
          void handleAnswerSubmit(opt.id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [question, isAnswered, isLastQuestion, submitting]);

  if (!question) return null;

  const progressPct = Math.round(
    ((currentIdx + (isAnswered ? 1 : 0)) / session.totalQuestions) * 100,
  );

  const feedback = lastFeedback || (question.answered
    ? {
        questionId: question.id,
        isCorrect: Boolean(question.isCorrect),
        accuracyScore: question.accuracyScore,
        pointsAwarded: question.pointsAwarded,
        feedbackLabel: question.feedbackLabel || '',
        correctOptionId: question.correctOptionId ?? null,
        correctAnswerDisplay: question.correctAnswerDisplay || '',
        countryDetails: question.countryDetails!,
      }
    : null);

  const isFlagImageGrid =
    question.promptType === 'name-to-flag-image' ||
    question.promptType === 'population-highest-image';

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top HUD */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-900/10 bg-white/90 px-4 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-900 tabular-nums">
            Q {currentIdx + 1} / {session.totalQuestions}
          </span>
          <div className="hidden sm:block w-36 h-2 rounded-full bg-emerald-950/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums transition ${
              session.currentStreak >= 2
                ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-400/50'
                : 'bg-emerald-950/[0.05] text-emerald-800/75'
            }`}
          >
            <Flame
              className={`h-3.5 w-3.5 ${
                session.currentStreak >= 2 ? 'text-amber-500 fill-amber-400' : ''
              }`}
            />
            <span>{session.currentStreak}</span>
          </div>

          <div className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white tabular-nums shadow-xs">
            {session.score} pts
          </div>

          <button
            type="button"
            onClick={onQuit}
            title="Exit round"
            className="rounded-lg p-1.5 text-emerald-900/50 hover:bg-emerald-950/[0.06] hover:text-emerald-950 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Question Card */}
      <div
        key={question.id}
        className="animate-pop-in rounded-3xl border border-emerald-900/10 bg-white/95 p-5 sm:p-8 shadow-xl shadow-emerald-950/[0.06]"
      >
        {/* Badges */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-800">
              {CATEGORY_LABELS[question.category]}
            </span>
            <span className="rounded-full border border-emerald-900/10 bg-emerald-50/60 px-2.5 py-1 text-xs font-semibold text-emerald-900/75">
              {question.inputMode === 'type'
                ? 'Type Answer (+25%)'
                : isFlagImageGrid
                  ? 'Choose Flag Image'
                  : 'Multiple Choice'}
            </span>
            <span className="rounded-full bg-emerald-950/[0.05] px-2.5 py-1 text-[11px] font-semibold capitalize text-emerald-900/65">
              {question.difficulty}
            </span>
          </div>

          {!isAnswered && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="flex items-center gap-1 rounded-full border border-emerald-600/20 bg-emerald-50/70 px-3 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
            >
              <Lightbulb className="h-3.5 w-3.5 text-emerald-600" />
              <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
            </button>
          )}
        </div>

        {/* Prompt */}
        <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-emerald-950">
          {question.promptText}
        </h2>

        {showHint && !isAnswered && (
          <div className="mt-3 rounded-xl border border-emerald-300/60 bg-emerald-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-900">
            <span className="font-bold text-emerald-700">Hint:</span>{' '}
            {question.hint}
          </div>
        )}

        {/* Visual Flag Stage (when question displays a single subject flag) */}
        {question.subjectFlagIso2 && (
          <div className="my-6 flex flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-emerald-50/70 to-emerald-100/30 p-6 border border-emerald-900/[0.06]">
            <Flag
              iso2={question.subjectFlagIso2}
              size="hero"
              alt={question.subjectName || 'Mystery country flag'}
            />
            {question.subjectName && (
              <span className="mt-3.5 text-lg font-extrabold text-emerald-950">
                {question.subjectName}
              </span>
            )}
          </div>
        )}

        {/* Answer Input Area */}
        {question.inputMode === 'choice' && question.options ? (
          <div
            className={`mt-6 grid gap-3 ${
              isFlagImageGrid ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            {question.options.map((opt, idx) => {
              const isSelected =
                isAnswered &&
                question.userAnswer?.toLowerCase() === opt.id.toLowerCase();
              const isCorrectOption =
                isAnswered &&
                feedback?.correctOptionId?.toLowerCase() ===
                  opt.id.toLowerCase();

              let stateClasses =
                'border-emerald-900/12 bg-white hover:border-emerald-500 hover:bg-emerald-50/50 hover:shadow-md cursor-pointer';
              if (isAnswered) {
                if (isCorrectOption) {
                  stateClasses =
                    'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/40 cursor-default';
                } else if (isSelected && !isCorrectOption) {
                  stateClasses =
                    'border-rose-500 bg-rose-50 ring-2 ring-rose-400/35 cursor-default';
                } else {
                  stateClasses =
                    'border-emerald-900/10 bg-white/60 opacity-55 cursor-default';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAnswered || submitting}
                  onClick={() => void handleAnswerSubmit(opt.id)}
                  className={`group relative flex flex-col items-center justify-center rounded-2xl border p-3.5 sm:p-4 text-left transition-all ${stateClasses}`}
                >
                  <span className="absolute top-2.5 left-2.5 flex h-6 w-6 items-center justify-center rounded-md bg-emerald-950/[0.07] text-[11px] font-bold text-emerald-900/70">
                    {idx + 1}
                  </span>

                  {opt.flagIso2 ? (
                    <div className="w-full pt-4">
                      <Flag
                        iso2={opt.flagIso2}
                        size="card"
                        alt={
                          question.promptType === 'name-to-flag-image'
                            ? `Flag choice ${idx + 1}`
                            : `${opt.label} flag`
                        }
                      />
                      {question.promptType === 'population-highest-image' && (
                        <div className="mt-2.5 text-center">
                          <span className="block text-sm font-bold text-emerald-950">
                            {opt.label}
                          </span>
                          {opt.sublabel && (
                            <span className="text-[11px] text-emerald-800/65">
                              {opt.sublabel}
                            </span>
                          )}
                        </div>
                      )}
                      {question.promptType === 'name-to-flag-image' &&
                        isAnswered &&
                        isCorrectOption && (
                          <div className="mt-2 text-center text-xs font-bold text-emerald-700">
                            ✓ {feedback?.countryDetails?.name}
                          </div>
                        )}
                    </div>
                  ) : (
                    <div className="w-full pl-8 pr-2 py-1">
                      <span className="block text-base font-bold text-emerald-950">
                        {opt.label}
                      </span>
                      {opt.sublabel && (
                        <span className="mt-0.5 block text-xs text-emerald-800/65">
                          {opt.sublabel}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          /* Type Answer Mode */
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleAnswerSubmit(typedValue);
            }}
            className="mt-6"
          >
            <div className="relative">
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  disabled={isAnswered || submitting}
                  value={typedValue}
                  onChange={(e) => setTypedValue(e.target.value)}
                  placeholder={
                    question.category === 'population'
                      ? 'e.g. 68M, 1.4B, or 68,000,000'
                      : question.category === 'currency'
                        ? 'Type currency name or code (e.g. Yen or JPY)'
                        : question.category === 'capital'
                          ? 'Type the capital city...'
                          : question.category === 'region'
                            ? 'Type continent or subregion...'
                            : 'Type the country name...'
                  }
                  autoComplete="off"
                  className="w-full rounded-2xl border border-emerald-900/20 bg-emerald-50/40 px-4 py-3.5 text-base font-semibold text-emerald-950 placeholder:font-normal placeholder:text-emerald-900/40 focus:border-emerald-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/15 disabled:opacity-60 transition"
                />
                <button
                  type="submit"
                  aria-label="Check answer"
                  disabled={isAnswered || submitting || !typedValue.trim()}
                  className="flex shrink-0 items-center gap-2 rounded-2xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-700/20 hover:bg-emerald-500 disabled:opacity-50 transition cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Check</span>
                </button>
              </div>

              {/* Population Quick Shorthand Chips */}
              {question.category === 'population' && !isAnswered && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-emerald-900/60">
                    Quick suffix:
                  </span>
                  {['K', 'M', 'B'].map((suffix) => (
                    <button
                      key={suffix}
                      type="button"
                      onClick={() => {
                        const clean = typedValue.replace(/[a-zA-Z\s]+$/, '');
                        setTypedValue(`${clean}${suffix}`);
                        inputRef.current?.focus();
                      }}
                      className="rounded-lg border border-emerald-700/20 bg-emerald-50 px-2.5 py-1 font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                    >
                      +{suffix}
                    </button>
                  ))}
                  <span className="text-emerald-900/50">
                    (Within ±45% earns points · ±10% = Bullseye!)
                  </span>
                </div>
              )}

              {/* Optional Autocomplete Suggestions for text categories */}
              {question.category !== 'population' && !isAnswered && (
                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => setAutocompleteEnabled((v) => !v)}
                    className="inline-flex items-center gap-1.5 font-medium text-emerald-800/70 hover:text-emerald-950 cursor-pointer"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>
                      Smart suggestions:{' '}
                      <strong>{autocompleteEnabled ? 'On' : 'Off'}</strong>
                    </span>
                  </button>
                  <span className="text-emerald-900/50">
                    Accents & small typos forgiven
                  </span>
                </div>
              )}

              {suggestions.length > 0 && !isAnswered && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {suggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => {
                        setTypedValue(item);
                        inputRef.current?.focus();
                      }}
                      className="rounded-full border border-emerald-600/25 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </form>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Post-Answer Feedback & Country Fact Card */}
        {isAnswered && feedback && (
          <div className="animate-pop-in mt-6 space-y-4">
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 ${
                feedback.isCorrect
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                  : 'border-rose-300 bg-rose-50 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {feedback.isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                )}
                <div>
                  <p className="text-sm font-extrabold">
                    {feedback.feedbackLabel ||
                      (feedback.isCorrect ? 'Correct!' : 'Not quite!')}
                  </p>
                  {!feedback.isCorrect && feedback.correctAnswerDisplay && (
                    <p className="mt-0.5 text-xs font-semibold opacity-85">
                      Answer: {feedback.correctAnswerDisplay}
                    </p>
                  )}
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold tabular-nums ${
                  feedback.pointsAwarded > 0
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-200/80 text-rose-900'
                }`}
              >
                +{feedback.pointsAwarded} pts
              </span>
            </div>

            {feedback.countryDetails && (
              <div className="rounded-2xl border border-emerald-900/10 bg-emerald-950/[0.025] p-4">
                <div className="mb-3 flex items-center gap-3">
                  <Flag
                    iso2={feedback.countryDetails.iso2}
                    size="sm"
                    alt={feedback.countryDetails.name}
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-emerald-950">
                      {feedback.countryDetails.name}
                    </h3>
                    <p className="text-xs text-emerald-800/70">
                      {feedback.countryDetails.subregion},{' '}
                      {feedback.countryDetails.region}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-900/[0.06]">
                    <span className="block text-[10px] font-bold uppercase text-emerald-800/60">
                      Capital
                    </span>
                    <span className="font-bold text-emerald-950">
                      {feedback.countryDetails.capital}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-900/[0.06]">
                    <span className="block text-[10px] font-bold uppercase text-emerald-800/60">
                      Population
                    </span>
                    <span className="font-bold text-emerald-950 tabular-nums">
                      {feedback.countryDetails.populationFormatted}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-900/[0.06]">
                    <span className="block text-[10px] font-bold uppercase text-emerald-800/60">
                      Currency
                    </span>
                    <span className="font-bold text-emerald-950">
                      {feedback.countryDetails.currencyCode} (
                      {feedback.countryDetails.currencySymbol})
                    </span>
                  </div>
                  <div className="rounded-xl bg-white p-2.5 border border-emerald-900/[0.06]">
                    <span className="block text-[10px] font-bold uppercase text-emerald-800/60">
                      Area
                    </span>
                    <span className="font-bold text-emerald-950 tabular-nums">
                      {feedback.countryDetails.areaKm2.toLocaleString('en-US')} km²
                    </span>
                  </div>
                </div>

                <p className="mt-3 flex items-start gap-1.5 text-xs text-emerald-900/80 leading-relaxed">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>{feedback.countryDetails.funFact}</span>
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-900/20 hover:bg-emerald-600 transition cursor-pointer"
            >
              <span>
                {isLastQuestion ? 'View Final Results' : 'Next Question'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
