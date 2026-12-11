import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../../database/entities/player.entity';
import { GameSession } from '../../database/entities/game-session.entity';

@Injectable()
export class PlayersService {
  constructor(
    @InjectRepository(Player)
    private readonly playerRepo: Repository<Player>,
    @InjectRepository(GameSession)
    private readonly sessionRepo: Repository<GameSession>,
  ) {}

  async upsertByName(rawName: string): Promise<Player> {
    const cleanName = rawName.trim().replace(/\s+/g, ' ').slice(0, 32);
    const normalizedName = cleanName.toLowerCase();

    let player = await this.playerRepo.findOne({ where: { normalizedName } });
    if (!player) {
      player = this.playerRepo.create({
        name: cleanName,
        normalizedName,
      });
      player = await this.playerRepo.save(player);
    } else if (player.name !== cleanName) {
      player.name = cleanName;
      player = await this.playerRepo.save(player);
    }
    return player;
  }

  async findById(id: string) {
    const player = await this.playerRepo.findOne({ where: { id } });
    if (!player) {
      throw new NotFoundException(`Player ${id} not found`);
    }
    const recentSessions = await this.sessionRepo.find({
      where: { playerId: id, status: 'completed' },
      order: { createdAt: 'DESC' },
      take: 10,
    });
    return {
      ...player,
      recentSessions: recentSessions.map((s) => ({
        id: s.id,
        category: s.category,
        inputMode: s.inputMode,
        difficulty: s.difficulty,
        score: s.score,
        correctCount: s.correctCount,
        totalQuestions: s.totalQuestions,
        bestStreak: s.bestStreak,
        completedAt: s.completedAt,
      })),
    };
  }
}
