import { Queue, QueueEvents, Worker } from 'bullmq';
import Redis from 'ioredis';
import request from 'supertest';
import app from '../src/app.js';
import prisma from '../src/config/database.js';
import env from '../src/config/env.js';
import { findPatientsNeedingReminder, processDailyReminders } from '../src/jobs/reminderJob.js';
import { getTodayUtcDateString } from '../src/utils/dateUtils.js';

describe('BullMQ Daily Reminder Background Job', () => {
  const today = getTodayUtcDateString();

  beforeEach(async () => {
    await prisma.doctorPatient.deleteMany();
    await prisma.glucoseReading.deleteMany();
    await prisma.user.deleteMany();
  });

  it('flags patients with fewer than 4 readings and excludes complete patients and doctors', async () => {
    const completeAgent = request.agent(app);
    await completeAgent.post('/api/v1/auth/register').send({
      name: 'Complete Patient',
      email: 'complete@example.com',
      password: 'Password123',
    });
    await completeAgent.post('/api/v1/auth/login').send({
      email: 'complete@example.com',
      password: 'Password123',
    });
    for (const slot of ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']) {
      await completeAgent.post('/api/v1/readings').send({ date: today, slot, value: 110 });
    }

    const partialAgent = request.agent(app);
    await partialAgent.post('/api/v1/auth/register').send({
      name: 'Partial Patient',
      email: 'partial@example.com',
      password: 'Password123',
    });
    await partialAgent.post('/api/v1/auth/login').send({
      email: 'partial@example.com',
      password: 'Password123',
    });
    await partialAgent.post('/api/v1/readings').send({
      date: today,
      slot: 'MORNING',
      value: 102,
    });

    await request(app).post('/api/v1/auth/register').send({
      name: 'Dr. Ignore',
      email: 'doc@example.com',
      password: 'Password123',
      role: 'DOCTOR',
    });

    const needing = await findPatientsNeedingReminder(today);
    expect(needing).toHaveLength(1);
    expect(needing[0].email).toBe('partial@example.com');
    expect(needing[0].readingsCount).toBe(1);
    expect(needing[0].remaining).toBe(3);

    const logs = [];
    const summary = await processDailyReminders(
      { date: today },
      { info: (msg) => logs.push(msg) }
    );
    expect(summary.remindersSent).toBe(1);
    expect(logs[0]).toContain('partial@example.com');
    expect(logs[0]).toContain('1/4 readings');
  });

  it('executes daily reminder job through BullMQ Queue and Worker', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Zero Readings Patient',
      email: 'zero@example.com',
      password: 'Password123',
    });

    const queueName = `test-reminders-${Date.now()}`;
    const conn = new Redis(env.redisUrl, { maxRetriesPerRequest: null });
    const queue = new Queue(queueName, { connection: conn });
    const queueEvents = new QueueEvents(queueName, { connection: conn });
    const worker = new Worker(
      queueName,
      async (job) => processDailyReminders(job.data, { info: () => {} }),
      { connection: conn }
    );

    try {
      await queueEvents.waitUntilReady();
      const job = await queue.add('manual-reminder-check', { date: today });
      const result = await job.waitUntilFinished(queueEvents, 5000);

      expect(result.remindersSent).toBe(1);
      expect(result.patients[0].email).toBe('zero@example.com');
      expect(result.patients[0].remaining).toBe(4);
    } finally {
      await worker.close();
      await queueEvents.close();
      await queue.close();
      await conn.quit();
    }
  });
});
