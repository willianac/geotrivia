import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { GameSession } from './game-session.entity';
import { Country } from './country.entity';

export type QuestionCategory =
  | 'flag'
  | 'capital'
  | 'population'
  | 'currency'
  | 'region';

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

@Entity('game_questions')
export class GameQuestion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  sessionId: string;

  @ManyToOne(() => GameSession, (session) => session.questions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sessionId' })
  session: GameSession;

  @Column({ type: 'integer' })
  questionIndex: number;

  @Column({ type: 'integer' })
  countryId: number;

  @ManyToOne(() => Country, { eager: true })
  @JoinColumn({ name: 'countryId' })
  country: Country;

  @Column({ type: 'varchar', length: 24 })
  category: QuestionCategory;

  @Column({ type: 'varchar', length: 16 })
  inputMode: 'choice' | 'type';

  @Column({ type: 'varchar', length: 40 })
  promptType: QuestionPromptType;

  @Column({ type: 'varchar', length: 240 })
  promptText: string;

  @Column({ type: 'simple-json', nullable: true })
  options: QuestionOption[] | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  correctOptionId: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  userAnswer: string | null;

  @Column({ type: 'boolean', default: false })
  answered: boolean;

  @Column({ type: 'boolean', nullable: true })
  isCorrect: boolean | null;

  @Column({ type: 'integer', default: 0 })
  accuracyScore: number;

  @Column({ type: 'integer', default: 0 })
  pointsAwarded: number;
}
