import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/database.js';
import { getTodayUtcDateString } from '../src/utils/dateUtils.js';

describe('Glucose Readings API (/api/v1/readings)', () => {
  const today = getTodayUtcDateString();
  const yesterdayDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const tomorrowDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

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

  it('rejects unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/readings');
    expect(res.status).toBe(401);
  });

  describe('POST /api/v1/readings & validation rules', () => {
    it('creates valid readings including boundary values 40 and 600', async () => {
      const res1 = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING',
        value: 40,
      });
      expect(res1.status).toBe(201);
      expect(res1.body.data.value).toBe(40);
      expect(res1.body.data.date).toBe(today);

      const res2 = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'AFTER_BREAKFAST',
        value: 600,
      });
      expect(res2.status).toBe(201);
      expect(res2.body.data.value).toBe(600);
    });

    it('rejects missing glucose value', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING',
      });
      expect(res.status).toBe(400);
      expect(res.body.errors).toContainEqual({
        field: 'value',
        message: 'Please enter a glucose value.',
      });
    });

    it('rejects out-of-range and decimal glucose values', async () => {
      for (const badValue of [39, 601, 110.5, 'abc']) {
        const res = await agentA.post('/api/v1/readings').send({
          date: today,
          slot: 'MORNING',
          value: badValue,
        });
        expect(res.status).toBe(400);
        expect(res.body.errors).toContainEqual({
          field: 'value',
          message: 'Value must be between 40 and 600 mg/dl.',
        });
      }
    });

    it('rejects future dates', async () => {
      const res = await agentA.post('/api/v1/readings').send({
        date: tomorrowDate,
        slot: 'MORNING',
        value: 110,
      });
      expect(res.status).toBe(400);
      expect(res.body.errors).toContainEqual({
        field: 'date',
        message: 'Date cannot be in the future.',
      });
    });

    it('rejects duplicate slot on the same date', async () => {
      await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'AFTER_LUNCH',
        value: 135,
      });

      const dup = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'AFTER_LUNCH',
        value: 140,
      });
      expect(dup.status).toBe(409);
      expect(dup.body.message).toBe('You already have an After lunch reading for this date.');
    });

    it('enforces maximum 4 readings per day', async () => {
      const slots = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
      for (const slot of slots) {
        const res = await agentA.post('/api/v1/readings').send({
          date: today,
          slot,
          value: 120,
        });
        expect(res.status).toBe(201);
      }

      const fifth = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING',
        value: 125,
      });
      expect(fifth.status).toBe(409);
      expect(fifth.body.message).toBe('You can add only 4 readings per day.');
    });
  });

  describe('GET, PUT, DELETE & Ownership Isolation', () => {
    it('lists paginated readings and filters by date', async () => {
      await agentA.post('/api/v1/readings').send({ date: today, slot: 'MORNING', value: 100 });
      await agentA.post('/api/v1/readings').send({ date: today, slot: 'AFTER_LUNCH', value: 140 });
      await agentA.post('/api/v1/readings').send({ date: yesterdayDate, slot: 'MORNING', value: 95 });

      const page1 = await agentA.get('/api/v1/readings?page=1&limit=2');
      expect(page1.status).toBe(200);
      expect(page1.body.data.readings).toHaveLength(2);
      expect(page1.body.data.pagination).toEqual({
        page: 1,
        limit: 2,
        total: 3,
        totalPages: 2,
      });

      const filtered = await agentA.get(`/api/v1/readings?date=${yesterdayDate}`);
      expect(filtered.status).toBe(200);
      expect(filtered.body.data.readings).toHaveLength(1);
      expect(filtered.body.data.readings[0].value).toBe(95);
    });

    it('updates and deletes an owned reading', async () => {
      const created = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING',
        value: 105,
      });
      const id = created.body.data.id;

      const updated = await agentA.put(`/api/v1/readings/${id}`).send({
        date: today,
        slot: 'AFTER_BREAKFAST',
        value: 150,
      });
      expect(updated.status).toBe(200);
      expect(updated.body.data.slot).toBe('AFTER_BREAKFAST');
      expect(updated.body.data.value).toBe(150);

      const deleted = await agentA.delete(`/api/v1/readings/${id}`);
      expect(deleted.status).toBe(200);

      const afterDelete = await agentA.get(`/api/v1/readings/${id}`);
      expect(afterDelete.status).toBe(404);
    });

    it('prevents User B from reading, updating, or deleting User A readings', async () => {
      const created = await agentA.post('/api/v1/readings').send({
        date: today,
        slot: 'MORNING',
        value: 112,
      });
      const id = created.body.data.id;

      const listB = await agentB.get('/api/v1/readings');
      expect(listB.body.data.readings).toHaveLength(0);

      const getB = await agentB.get(`/api/v1/readings/${id}`);
      expect(getB.status).toBe(404);

      const putB = await agentB.put(`/api/v1/readings/${id}`).send({
        date: today,
        slot: 'MORNING',
        value: 130,
      });
      expect(putB.status).toBe(404);

      const delB = await agentB.delete(`/api/v1/readings/${id}`);
      expect(delB.status).toBe(404);
    });

    it('rejects invalid UUID reading IDs with 400', async () => {
      const res = await agentA.get('/api/v1/readings/not-a-uuid');
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('Invalid reading ID.');
    });
  });
});
