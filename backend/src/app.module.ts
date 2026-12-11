import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './modules/health/health.module';
import { CountriesModule } from './modules/countries/countries.module';
import { PlayersModule } from './modules/players/players.module';
import { GamesModule } from './modules/games/games.module';
import { LeaderboardModule } from './modules/leaderboard/leaderboard.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    HealthModule,
    CountriesModule,
    PlayersModule,
    GamesModule,
    LeaderboardModule,
  ],
})
export class AppModule {}
