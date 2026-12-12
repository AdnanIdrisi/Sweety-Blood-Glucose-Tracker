import Redis from 'ioredis';
import env from './env.js';

let redisClient = null;

function createRedisClient() {
  if (!env.redisUrl) {
    return null;
  }

  const client = new Redis(env.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  });

  client.on('error', (err) => {
    if (env.nodeEnv !== 'test') {
      console.warn(`[Redis] Connection warning: ${err.message}`);
    }
  });

  return client;
}

export function getRedisClient() {
  if (!redisClient && env.redisUrl) {
    redisClient = createRedisClient();
  }
  return redisClient;
}

async function ensureConnected(client) {
  if (!client) return false;
  if (client.status === 'ready') return true;
  if (client.status === 'wait') {
    await client.connect();
    return client.status === 'ready';
  }
  return false;
}

export async function getCachedJson(key) {
  try {
    const client = getRedisClient();
    if (!(await ensureConnected(client))) return null;
    const raw = await client.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function setCachedJson(key, value, ttlSeconds = 300) {
  try {
    const client = getRedisClient();
    if (!(await ensureConnected(client))) return;
    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch {
    // Fail-open: cache errors should never break API requests
  }
}

export async function invalidateUserReportCache(userId) {
  try {
    const client = getRedisClient();
    if (!(await ensureConnected(client))) return;

    const pattern = `reports:${userId}:*`;
    let cursor = '0';
    do {
      const [nextCursor, keys] = await client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } while (cursor !== '0');
  } catch {
    // Fail-open
  }
}

export async function disconnectRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
  }
}
