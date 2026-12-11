import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { LeaderboardService } from './leaderboard.service';

@ApiTags('leaderboard')
@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboardService: LeaderboardService) {}

  @Get()
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'inputMode', required: false })
  @ApiQuery({ name: 'difficulty', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getLeaderboard(
    @Query('category') category?: string,
    @Query('inputMode') inputMode?: string,
    @Query('difficulty') difficulty?: string,
    @Query('limit') limit?: string,
  ) {
    return this.leaderboardService.getTopScores({
      category,
      inputMode,
      difficulty,
      limit: limit ? Number(limit) : 15,
    });
  }
}
