import { Controller, Get, Query } from '@nestjs/common';
import { ApiQuery, ApiTags } from '@nestjs/swagger';
import { CountriesService } from './countries.service';

@ApiTags('countries')
@Controller('countries')
export class CountriesController {
  constructor(private readonly countriesService: CountriesService) {}

  @Get()
  @ApiQuery({ name: 'region', required: false })
  @ApiQuery({ name: 'difficulty', required: false })
  @ApiQuery({ name: 'search', required: false })
  findAll(
    @Query('region') region?: string,
    @Query('difficulty') difficulty?: string,
    @Query('search') search?: string,
  ) {
    return this.countriesService.findAll({ region, difficulty, search });
  }

  @Get('stats')
  getStats() {
    return this.countriesService.getStats();
  }

  @Get('hints')
  getHints() {
    return this.countriesService.getAutocompleteHints();
  }
}
