import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Country } from '../../database/entities/country.entity';

@Injectable()
export class CountriesService {
  constructor(
    @InjectRepository(Country)
    private readonly countryRepo: Repository<Country>,
  ) {}

  async findAll(filters?: {
    region?: string;
    difficulty?: string;
    search?: string;
  }): Promise<Country[]> {
    const all = await this.countryRepo.find({ order: { name: 'ASC' } });
    return all.filter((c) => {
      if (filters?.region && filters.region !== 'all' && c.region !== filters.region) {
        return false;
      }
      if (
        filters?.difficulty &&
        filters.difficulty !== 'all' &&
        c.difficulty !== filters.difficulty
      ) {
        return false;
      }
      if (filters?.search) {
        const q = filters.search.toLowerCase();
        const match =
          c.name.toLowerCase().includes(q) ||
          c.capital.toLowerCase().includes(q) ||
          c.region.toLowerCase().includes(q) ||
          c.currencyName.toLowerCase().includes(q) ||
          c.currencyCode.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }

  async getStats() {
    const all = await this.countryRepo.find();
    const byRegion: Record<string, number> = {};
    const byDifficulty: Record<string, number> = {};

    for (const c of all) {
      byRegion[c.region] = (byRegion[c.region] || 0) + 1;
      byDifficulty[c.difficulty] = (byDifficulty[c.difficulty] || 0) + 1;
    }

    return {
      totalCountries: all.length,
      byRegion,
      byDifficulty,
    };
  }

  async getAutocompleteHints() {
    const all = await this.countryRepo.find({ order: { name: 'ASC' } });
    return {
      countries: all.map((c) => c.name),
      capitals: Array.from(new Set(all.map((c) => c.capital))).sort(),
      currencies: Array.from(
        new Set(all.map((c) => `${c.currencyName} (${c.currencyCode})`)),
      ).sort(),
      regions: Array.from(new Set(all.map((c) => c.region))).sort(),
    };
  }
}
