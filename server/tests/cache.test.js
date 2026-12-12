import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/database.js';
import { getRedisClient } from '../src/config/redis.js';

describe('Redis Report Caching & Invalidation', () => {
  let agentA;
  let userAId;
  let agentB;
  let userBId;

  beforeEach(async () => {
    await prisma.glucoseReading.deleteMany();
    await prisma.user.deleteMany();

    const redis = getRedisClient();
    if (redis) {
      if (redis.status === 'wait') await redis.connect();
      await redis.flushdb();
    }

    agentA = request.agent(app);
    const regA = await agentA.post('/api/v1/auth/register').send({
      name: 'User A',
      email: 'cachea@example.com',
      password: 'Password123',
    });
    userAId = regA.body.data.user.id;
    await agentA.post('/api/v1/auth/login').send({
      email: 'cachea@example.com',
      password: 'Password123',
    });

    agentB = request.agent(app);
    const regB = await agentB.post('/api/v1/auth/register').send({
      name: 'User B',
      email: 'cacheb@example.com',
      password: 'Password123',
    });
    userBId = regB.body.data.user.id;
    await agentB.post('/api/v1/auth/login').send({
      email: 'cacheb@example.com',
      password: 'Password123',
    });
  });

  it('caches report results in Redis and invalidates on reading create, update, and delete', async () => {
    const redis = getRedisClient();
    const date = '2026-10-15';
    const cacheKey = `reports:${userAId}:daily:${date}`;

    // 1. Create initial reading and fetch daily report -> populates Redis cache
    const created = await agentA.post('/api/v1/readings').send({
      date,
      slot: 'MORNING',
      value: 100,
    });
    const readingId = created.body.data.id;

    const firstReport = await agentA.get(`/api/v1/reports/daily?date=${date}`);
    expect(firstReport.status).toBe(200);
    expect(firstReport.body.data.stats.average).toBe(100);

    const cachedRaw = await redis.get(cacheKey);
    expect(cachedRaw).not.toBeNull();
    expect(JSON.parse(cachedRaw).stats.average).toBe(100);

    // 2. Also populate User B's cache key to ensure User A's mutations don't clear User B
    await agentB.get(`/api/v1/reports/daily?date=${date}`);
    const userBKey = `reports:${userBId}:daily:${date}`;
    expect(await redis.get(userBKey)).not.toBeNull();

    // 3. Create second reading -> invalidates User A cache, leaves User B cache intact
    await agentA.post('/api/v1/readings').send({
      date,
      slot: 'AFTER_LUNCH',
      value: 140,
    });
    expect(await redis.get(cacheKey)).toBeNull();
    expect(await redis.get(userBKey)).not.toBeNull();

    const secondReport = await agentA.get(`/api/v1/reports/daily?date=${date}`);
    expect(secondReport.body.data.stats.average).toBe(120);
    expect(await redis.get(cacheKey)).not.toBeNull();

    // 4. Update reading -> invalidates cache and updates report
    await agentA.put(`/api/v1/readings/${readingId}`).send({
      date,
      slot: 'MORNING',
      value: 120,
    });
    expect(await redis.get(cacheKey)).toBeNull();

    const thirdReport = await agentA.get(`/api/v1/reports/daily?date=${date}`);
    expect(thirdReport.body.data.stats.average).toBe(130);
    expect(await redis.get(cacheKey)).not.toBeNull();

    // 5. Delete reading -> invalidates cache and updates report
    await agentA.delete(`/api/v1/readings/${readingId}`);
    expect(await redis.get(cacheKey)).toBeNull();

    const fourthReport = await agentA.get(`/api/v1/reports/daily?date=${date}`);
    expect(fourthReport.body.data.stats.count).toBe(1);
    expect(fourthReport.body.data.stats.average).toBe(140);
  });
});
