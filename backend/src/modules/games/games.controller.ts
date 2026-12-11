import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { GamesService } from './games.service';
import { CreateGameDto } from './dto/create-game.dto';
import { SubmitAnswerDto } from './dto/submit-answer.dto';

@ApiTags('games')
@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Post()
  create(@Body() dto: CreateGameDto) {
    return this.gamesService.createSession(dto);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.gamesService.getSession(id);
  }

  @Post(':id/answer')
  submitAnswer(@Param('id') id: string, @Body() dto: SubmitAnswerDto) {
    return this.gamesService.submitAnswer(id, dto);
  }
}
