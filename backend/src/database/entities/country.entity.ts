import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('countries')
export class Country {
  @PrimaryGeneratedColumn()
  id: number;

  @Index({ unique: true })
  @Column({ type: 'varchar', length: 2 })
  iso2: string;

  @Column({ type: 'varchar', length: 3 })
  iso3: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'simple-json' })
  aliases: string[];

  @Column({ type: 'varchar', length: 120 })
  capital: string;

  @Column({ type: 'simple-json' })
  capitalAliases: string[];

  @Column({ type: 'integer' })
  population: number;

  @Column({ type: 'varchar', length: 60 })
  region: string;

  @Column({ type: 'varchar', length: 80 })
  subregion: string;

  @Column({ type: 'varchar', length: 80 })
  currencyName: string;

  @Column({ type: 'varchar', length: 10 })
  currencyCode: string;

  @Column({ type: 'varchar', length: 16 })
  currencySymbol: string;

  @Column({ type: 'integer' })
  areaKm2: number;

  @Column({ type: 'varchar', length: 24 })
  callingCode: string;

  @Column({ type: 'varchar', length: 160 })
  languages: string;

  @Column({ type: 'text' })
  funFact: string;

  @Column({ type: 'varchar', length: 16 })
  difficulty: 'easy' | 'medium' | 'hard';
}
