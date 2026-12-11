import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  DifficultyLevel,
  GameCategory,
  InputMode,
} from '../../../database/entities/game-session.entity';

export class CreateGameDto {
  @ApiProperty({ example: 'ExplorerJane' })
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  playerName: string;

  @ApiPropertyOptional({
    enum: ['all', 'flag', 'capital', 'population', 'currency', 'region'],
    default: 'all',
  })
  @IsOptional()
  @IsIn(['all', 'flag', 'capital', 'population', 'currency', 'region'])
  category?: GameCategory;

  @ApiPropertyOptional({
    enum: ['choice', 'type', 'mixed'],
    default: 'mixed',
  })
  @IsOptional()
  @IsIn(['choice', 'type', 'mixed'])
  inputMode?: InputMode;

  @ApiPropertyOptional({
    enum: ['easy', 'medium', 'hard', 'all'],
    default: 'all',
  })
  @IsOptional()
  @IsIn(['easy', 'medium', 'hard', 'all'])
  difficulty?: DifficultyLevel;

  @ApiPropertyOptional({ minimum: 5, maximum: 20, default: 10 })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(20)
  questionCount?: number;
}
