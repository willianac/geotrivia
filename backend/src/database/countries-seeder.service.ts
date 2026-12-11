import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Country } from './entities/country.entity';

interface RawCountrySeed {
  iso2: string;
  iso3: string;
  name: string;
  aliases: string[];
  capital: string;
  capitalAliases: string[];
  population: number;
  region: string;
  subregion: string;
  currencyName: string;
  currencyCode: string;
  currencySymbol: string;
  areaKm2: number;
  callingCode: string;
  languages: string;
  funFact: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

@Injectable()
export class CountriesSeederService implements OnModuleInit {
  private readonly logger = new Logger(CountriesSeederService.name);

  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seed();
  }

  async seed(): Promise<number> {
    const existingCount = await this.countryRepo.count();
    const seedPath = this.resolveSeedPath();
    const rawData: RawCountrySeed[] = JSON.parse(
      fs.readFileSync(seedPath, 'utf-8'),
    );

    if (existingCount >= rawData.length) {
      this.logger.log(
        `Database already seeded with ${existingCount} countries.`,
      );
      return existingCount;
    }

    const existingIso2 = new Set(
      (await this.countryRepo.find({ select: ['iso2'] })).map((c) => c.iso2),
    );

    const toInsert = rawData
      .filter((item) => !existingIso2.has(item.iso2))
      .map((item) => this.countryRepo.create(item));

    if (toInsert.length > 0) {
      await this.countryRepo.save(toInsert);
      this.logger.log(`Seeded ${toInsert.length} countries into database.`);
    }

    return this.countryRepo.count();
  }

  private resolveSeedPath(): string {
    const candidates = [
      path.join(__dirname, 'seed', 'countries.seed.json'),
      path.join(process.cwd(), 'src', 'database', 'seed', 'countries.seed.json'),
      path.join(process.cwd(), 'dist', 'database', 'seed', 'countries.seed.json'),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        return candidate;
      }
    }
    throw new Error(
      `Could not find countries.seed.json in any of: ${candidates.join(', ')}`,
    );
  }
}
