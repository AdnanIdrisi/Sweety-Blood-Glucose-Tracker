import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/database.js';

describe('Reports API (/api/v1/reports)', () => {
  let agentA;
  let agentB;

  beforeEach(async () => {
    await prisma.glucoseReading.deleteMany();
    await prisma.user.deleteMany();

    agentA = request.agent(app);
    await agentA.post('/api/v1/auth/register').send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'Password123',
    });
    await agentA.post('/api/v1/auth/login').send({
      email: 'usera@example.com',
      password: 'Password123',
    });

    agentB = request.agent(app);
    await agentB.post('/api/v1/auth/register').send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'Password123',
    });
    await agentB.post('/api/v1/auth/login').send({
      email: 'userb@example.com',
      password: 'Password123',
    });
  });

  afterAll(async () => {
    await prisma.glucoseReading.deleteMany();
    await prisma.user.deleteMany();
    await prisma.$disconnect();
  });

  it('rejects unauthenticated report requests with 401', async () => {
    const res = await request(app).get('/api/v1/reports/daily?date=2026-10-15');
    expect(res.status).toBe(401);
  });

  it('returns empty report with null statistics when no readings exist', async () => {
    const daily = await agentA.get('/api/v1/reports/daily?date=2026-10-15');
    expect(daily.status).toBe(200);
    expect(daily.body.data).toEqual({
      date: '2026-10-15',
      stats: { highest: null, lowest: null, average: null, count: 0 },
      readings: [],
    });

    const mtd = await agentA.get('/api/v1/reports/month-to-date?date=2026-10-15');
    expect(mtd.status).toBe(200);
    expect(mtd.body.data.stats).toEqual({
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    });
  });

  it('calculates daily report stats (1-decimal average) and orders slots', async () => {
    // Insert out of slot order to verify slot sorting
    await agentA.post('/api/v1/readings').send({ date: '2026-10-15', slot: 'AFTER_DINNER', value: 152 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-15', slot: 'MORNING', value: 98 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-15', slot: 'AFTER_LUNCH', value: 137 });
    // User B reading on same date should not be included
    await agentB.post('/api/v1/readings').send({ date: '2026-10-15', slot: 'MORNING', value: 500 });

    const res = await agentA.get('/api/v1/reports/daily?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data.stats).toEqual({
      highest: 152,
      lowest: 98,
      average: 129,
      count: 3,
    });
    expect(res.body.data.readings.map((r) => r.slot)).toEqual([
      'MORNING',
      'AFTER_LUNCH',
      'AFTER_DINNER',
    ]);

    // Verify 1-decimal rounding: (100 + 101 + 101) / 3 = 100.666... -> 100.7
    await agentA.post('/api/v1/readings').send({ date: '2026-10-16', slot: 'MORNING', value: 100 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-16', slot: 'AFTER_BREAKFAST', value: 101 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-16', slot: 'AFTER_LUNCH', value: 101 });

    const roundedRes = await agentA.get('/api/v1/reports/daily?date=2026-10-16');
    expect(roundedRes.body.data.stats.average).toBe(100.7);
  });

  it('respects inclusive month-to-date boundaries and excludes later dates', async () => {
    await agentA.post('/api/v1/readings').send({ date: '2026-09-30', slot: 'MORNING', value: 80 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-01', slot: 'MORNING', value: 100 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-15', slot: 'AFTER_LUNCH', value: 160 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-16', slot: 'MORNING', value: 250 });

    const res = await agentA.get('/api/v1/reports/month-to-date?date=2026-10-15');
    expect(res.status).toBe(200);
    expect(res.body.data.range).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-10-15',
    });
    expect(res.body.data.stats).toEqual({
      highest: 160,
      lowest: 100,
      average: 130,
      count: 2,
    });
  });

  it('calculates previous month including January -> December year transition', async () => {
    await agentA.post('/api/v1/readings').send({ date: '2025-11-30', slot: 'MORNING', value: 70 });
    await agentA.post('/api/v1/readings').send({ date: '2025-12-01', slot: 'MORNING', value: 110 });
    await agentA.post('/api/v1/readings').send({ date: '2025-12-31', slot: 'AFTER_DINNER', value: 145 });
    await agentA.post('/api/v1/readings').send({ date: '2026-01-01', slot: 'MORNING', value: 300 });

    const res = await agentA.get('/api/v1/reports/previous-month?date=2026-01-15');
    expect(res.status).toBe(200);
    expect(res.body.data.range).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
    expect(res.body.data.stats).toEqual({
      highest: 145,
      lowest: 110,
      average: 127.5,
      count: 2,
    });
  });

  it('returns chronologically ordered readings for monthly-trend', async () => {
    await agentA.post('/api/v1/readings').send({ date: '2026-10-10', slot: 'AFTER_DINNER', value: 150 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-02', slot: 'MORNING', value: 95 });
    await agentA.post('/api/v1/readings').send({ date: '2026-10-10', slot: 'MORNING', value: 105 });
    await agentB.post('/api/v1/readings').send({ date: '2026-10-05', slot: 'MORNING', value: 220 });

    const res = await agentA.get('/api/v1/reports/monthly-trend?month=2026-10');
    expect(res.status).toBe(200);
    expect(res.body.data.month).toBe('2026-10');
    expect(res.body.data.readings.map((r) => `${r.date}:${r.slot}`)).toEqual([
      '2026-10-02:MORNING',
      '2026-10-10:MORNING',
      '2026-10-10:AFTER_DINNER',
    ]);
  });

  it('rejects invalid date or month parameters with 400', async () => {
    const badDaily = await agentA.get('/api/v1/reports/daily?date=2026-02-30');
    expect(badDaily.status).toBe(400);

    const badTrend = await agentA.get('/api/v1/reports/monthly-trend?month=2026-13');
    expect(badTrend.status).toBe(400);
  });
});
