import prisma from '../src/config/database.js';
import { disconnectRedis } from '../src/config/redis.js';

afterAll(async () => {
  await prisma.$disconnect();
  await disconnectRedis();
});
