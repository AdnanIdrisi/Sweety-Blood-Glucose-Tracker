import app from './app.js';
import env from './config/env.js';
import prisma from './config/database.js';
import { disconnectRedis } from './config/redis.js';
import { initReminderScheduler, shutdownReminderScheduler } from './jobs/reminderQueue.js';

const server = app.listen(env.port, async () => {
  console.log(`Sweety API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  try {
    await initReminderScheduler();
  } catch (err) {
    console.warn(`[BullMQ] Scheduler startup warning: ${err.message}`);
  }
});

async function shutdown(signal) {
  console.log(`\n${signal} received. Closing server...`);
  server.close(async () => {
    await shutdownReminderScheduler();
    await prisma.$disconnect();
    await disconnectRedis();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
