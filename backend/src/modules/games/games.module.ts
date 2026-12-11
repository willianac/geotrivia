import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Country } from '../../database/entities/country.entity';
import { Player } from '../../database/entities/player.entity';
import { GameSession } from '../../database/entities/game-session.entity';
import { GameQuestion } from '../../database/entities/game-question.entity';
import { PlayersModule } from '../players/players.module';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Country, Player, GameSession, GameQuestion]),
    PlayersModule,
  ],
  controllers: [GamesController],
  providers: [GamesService],
  exports: [GamesService],
})
export class GamesModule {}
