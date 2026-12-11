import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Country } from '../../database/entities/country.entity';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
  ) {}

  @Get()
  async check() {
    const countriesCount = await this.countryRepo.count();
    return {
      status: 'ok',
      service: 'geotrivia-api',
      countriesCount,
      timestamp: new Date().toISOString(),
    };
  }
}
