import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { Country } from './entities/country.entity';
import { Player } from './entities/player.entity';
import { GameSession } from './entities/game-session.entity';
import { GameQuestion } from './entities/game-question.entity';
import { CountriesSeederService } from './countries-seeder.service';

export const ENTITIES = [Country, Player, GameSession, GameQuestion];

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const dbType =
          config.get<string>('DB_TYPE') ||
          (config.get<string>('DB_HOST') ? 'postgres' : 'sqlite');

        if (dbType === 'postgres') {
          return {
            type: 'postgres' as const,
            host: config.get<string>('DB_HOST', 'db'),
            port: Number(config.get<string>('DB_PORT', '5432')),
            username: config.get<string>('DB_USER', 'geotrivia'),
            password: config.get<string>('DB_PASSWORD', 'geotrivia_secret'),
            database: config.get<string>('DB_NAME', 'geotrivia'),
            entities: ENTITIES,
            synchronize: true,
            retryAttempts: 10,
            retryDelay: 2000,
          };
        }

        const sqlitePath = config.get<string>(
          'SQLITE_PATH',
          path.join(process.cwd(), 'data', 'geotrivia.sqlite'),
        );
        if (sqlitePath !== ':memory:') {
          fs.mkdirSync(path.dirname(sqlitePath), { recursive: true });
        }

        return {
          type: 'better-sqlite3' as const,
          database: sqlitePath,
          entities: ENTITIES,
          synchronize: true,
        };
      },
    }),
    TypeOrmModule.forFeature(ENTITIES),
  ],
  providers: [CountriesSeederService],
  exports: [TypeOrmModule, CountriesSeederService],
})
export class DatabaseModule {}
