import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GameSession } from '../../database/entities/game-session.entity';

@Injectable()
export class LeaderboardService {
  constructor(
    @InjectRepository(GameSession)
    private readonly sessionRepo: Repository<GameSession>,
  ) {}

  async getTopScores(params: {
    category?: string;
    inputMode?: string;
    difficulty?: string;
    limit?: number;
  }) {
    const limit = Math.min(Math.max(params.limit || 15, 1), 50);

    const qb = this.sessionRepo
      .createQueryBuilder('session')
      .leftJoinAndSelect('session.player', 'player')
      .where('session.status = :status', { status: 'completed' });

    if (params.category && params.category !== 'all') {
      qb.andWhere('session.category = :category', {
        category: params.category,
      });
    }
    if (params.inputMode && params.inputMode !== 'all') {
      qb.andWhere('session.inputMode = :inputMode', {
        inputMode: params.inputMode,
      });
    }
    if (params.difficulty && params.difficulty !== 'all') {
      qb.andWhere('session.difficulty = :difficulty', {
        difficulty: params.difficulty,
      });
    }

    const sessions = await qb
      .orderBy('session.score', 'DESC')
      .addOrderBy('session.correctCount', 'DESC')
      .addOrderBy('session.createdAt', 'DESC')
      .take(limit)
      .getMany();

    return sessions.map((s, idx) => ({
      rank: idx + 1,
      sessionId: s.id,
      playerId: s.playerId,
      playerName: s.player?.name || 'Explorer',
      score: s.score,
      correctCount: s.correctCount,
      totalQuestions: s.totalQuestions,
      accuracyPct: Math.round((s.correctCount / Math.max(1, s.totalQuestions)) * 100),
      bestStreak: s.bestStreak,
      category: s.category,
      inputMode: s.inputMode,
      difficulty: s.difficulty,
      completedAt: s.completedAt,
    }));
  }
}
