import app from './app.js';
import env from './config/env.js';
import prisma from './config/database.js';
import { disconnectRedis } from './config/redis.js';

const server = app.listen(env.port, () => {
  console.log(`Sweety API listening on http://localhost:${env.port} (${env.nodeEnv})`);
});

async function shutdown(signal) {
  console.log(`\n${signal} received. Closing server...`);
  server.close(async () => {
    await prisma.$disconnect();
    await disconnectRedis();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
