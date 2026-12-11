import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Player } from './player.entity';
import { GameQuestion } from './game-question.entity';

export type GameCategory =
  | 'all'
  | 'flag'
  | 'capital'
  | 'population'
  | 'currency'
  | 'region';

export type InputMode = 'choice' | 'type' | 'mixed';
export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'all';

@Entity('game_sessions')
export class GameSession {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  playerId: string;

  @ManyToOne(() => Player, (player) => player.sessions, {
    onDelete: 'CASCADE',
    eager: true,
  })
  @JoinColumn({ name: 'playerId' })
  player: Player;

  @Column({ type: 'varchar', length: 24 })
  category: GameCategory;

  @Column({ type: 'varchar', length: 16 })
  inputMode: InputMode;

  @Column({ type: 'varchar', length: 16 })
  difficulty: DifficultyLevel;

  @Column({ type: 'integer', default: 10 })
  totalQuestions: number;

  @Column({ type: 'integer', default: 0 })
  answeredCount: number;

  @Column({ type: 'integer', default: 0 })
  correctCount: number;

  @Column({ type: 'integer', default: 0 })
  score: number;

  @Column({ type: 'integer', default: 0 })
  currentStreak: number;

  @Column({ type: 'integer', default: 0 })
  bestStreak: number;

  @Column({ type: 'varchar', length: 16, default: 'active' })
  status: 'active' | 'completed';

  @OneToMany(() => GameQuestion, (q) => q.session, { cascade: true })
  questions: GameQuestion[];

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'varchar', length: 40, nullable: true })
  completedAt: string | null;
}
