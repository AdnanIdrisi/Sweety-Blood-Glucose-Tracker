import { Queue, Worker } from 'bullmq';
import Redis from 'ioredis';
import env from '../config/env.js';
import { processDailyReminders } from './reminderJob.js';

export const REMINDER_QUEUE_NAME = 'daily-reminders';

let connection = null;
let reminderQueue = null;
let reminderWorker = null;

function createBullConnection() {
  return new Redis(env.redisUrl, {
    maxRetriesPerRequest: null,
  });
}

export async function initReminderScheduler() {
  if (!env.redisUrl) {
    console.info('[BullMQ] REDIS_URL not set; daily reminder scheduler skipped.');
    return null;
  }

  connection = createBullConnection();

  reminderQueue = new Queue(REMINDER_QUEUE_NAME, { connection });
  reminderWorker = new Worker(
    REMINDER_QUEUE_NAME,
    async (job) => processDailyReminders(job.data),
    { connection }
  );

  reminderWorker.on('failed', (job, err) => {
    console.error(`[BullMQ] Reminder job ${job?.id} failed: ${err.message}`);
  });

  await reminderQueue.upsertJobScheduler(
    'daily-glucose-reminder',
    { pattern: '0 20 * * *' },
    {
      name: 'daily-glucose-reminder',
      data: {},
    }
  );

  console.info('[BullMQ] Daily reminder scheduler initialized (0 20 * * * UTC).');
  return { queue: reminderQueue, worker: reminderWorker };
}

export async function shutdownReminderScheduler() {
  if (reminderWorker) {
    await reminderWorker.close();
    reminderWorker = null;
  }
  if (reminderQueue) {
    await reminderQueue.close();
    reminderQueue = null;
  }
  if (connection) {
    await connection.quit();
    connection = null;
  }
}
