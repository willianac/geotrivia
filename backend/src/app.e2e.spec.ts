import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './app.module';

describe('Geotrivia API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.DB_TYPE = 'sqlite';
    process.env.SQLITE_PATH = ':memory:';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health reports seeded countries', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.countriesCount).toBe(135);
  });

  it('POST /api/players persists and reuses player name', async () => {
    const first = await request(app.getHttpServer())
      .post('/api/players')
      .send({ name: 'AtlasExplorer' })
      .expect(201);
    expect(first.body.id).toBeDefined();
    expect(first.body.name).toBe('AtlasExplorer');

    const second = await request(app.getHttpServer())
      .post('/api/players')
      .send({ name: 'atlasexplorer' })
      .expect(201);
    expect(second.body.id).toBe(first.body.id);
  });

  it('runs a full 5-question mixed game and records leaderboard score', async () => {
    const gameRes = await request(app.getHttpServer())
      .post('/api/games')
      .send({
        playerName: 'EmeraldRunner',
        category: 'all',
        inputMode: 'mixed',
        difficulty: 'easy',
        questionCount: 5,
      })
      .expect(201);

    const session = gameRes.body;
    expect(session.id).toBeDefined();
    expect(session.questions).toHaveLength(5);
    // Ensure answers are not leaked before submission
    expect(session.questions[0].correctOptionId).toBeUndefined();

    for (const q of session.questions) {
      const answer =
        q.inputMode === 'choice' && q.options?.length
          ? q.options[0].id
          : q.category === 'population'
            ? '50M'
            : 'Tokyo';

      const ansRes = await request(app.getHttpServer())
        .post(`/api/games/${session.id}/answer`)
        .send({ questionId: q.id, answer })
        .expect(201);

      expect(ansRes.body.result.countryDetails).toBeDefined();
      expect(typeof ansRes.body.result.isCorrect).toBe('boolean');
    }

    const finished = await request(app.getHttpServer())
      .get(`/api/games/${session.id}`)
      .expect(200);
    expect(finished.body.status).toBe('completed');
    expect(finished.body.answeredCount).toBe(5);

    const lb = await request(app.getHttpServer())
      .get('/api/leaderboard')
      .expect(200);
    expect(lb.body.length).toBeGreaterThanOrEqual(1);
    expect(lb.body[0].playerName).toBe('EmeraldRunner');
  });
});
