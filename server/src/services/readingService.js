import prisma from '../config/database.js';
import { invalidateUserReportCache } from '../config/redis.js';
import ApiError from '../utils/ApiError.js';
import { formatUtcDate, isValidDateString, parseUtcDate } from '../utils/dateUtils.js';
import { isValidUuid, SLOT_LABELS } from '../validators/readingValidator.js';

function serializeReading(reading) {
  return {
    id: reading.id,
    userId: reading.userId,
    date: formatUtcDate(reading.date),
    slot: reading.slot,
    value: reading.value,
    createdAt: reading.createdAt,
    updatedAt: reading.updatedAt,
  };
}

function assertValidReadingId(id) {
  if (!isValidUuid(id)) {
    throw new ApiError(400, 'Invalid reading ID.');
  }
}

async function assertDailyConstraints(tx, userId, parsedDate, slot, excludeId = null) {
  const dayCount = await tx.glucoseReading.count({
    where: {
      userId,
      date: parsedDate,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });

  if (dayCount >= 4) {
    throw new ApiError(409, 'You can add only 4 readings per day.');
  }

  const existingSlot = await tx.glucoseReading.findFirst({
    where: {
      userId,
      date: parsedDate,
      slot,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existingSlot) {
    throw new ApiError(409, `You already have an ${SLOT_LABELS[slot]} reading for this date.`);
  }
}

export async function createReading(userId, { date, slot, value }) {
  const parsedDate = parseUtcDate(date);

  try {
    const reading = await prisma.$transaction(async (tx) => {
      await assertDailyConstraints(tx, userId, parsedDate, slot);

      return tx.glucoseReading.create({
        data: {
          userId,
          date: parsedDate,
          slot,
          value,
        },
      });
    });

    await invalidateUserReportCache(userId);
    return serializeReading(reading);
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new ApiError(409, `You already have an ${SLOT_LABELS[slot]} reading for this date.`);
    }
    throw error;
  }
}

export async function getReadings(userId, query = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || 20;
  const limit = Math.min(100, Math.max(1, rawLimit));
  const skip = (page - 1) * limit;

  const where = { userId };

  if (query.date !== undefined && query.date !== '') {
    if (!isValidDateString(query.date)) {
      throw new ApiError(400, 'Date must be a valid YYYY-MM-DD date.');
    }
    where.date = parseUtcDate(query.date);
  }

  const [readings, total] = await Promise.all([
    prisma.glucoseReading.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: limit,
    }),
    prisma.glucoseReading.count({ where }),
  ]);

  return {
    readings: readings.map(serializeReading),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getReadingById(userId, id) {
  assertValidReadingId(id);

  const reading = await prisma.glucoseReading.findFirst({
    where: { id, userId },
  });

  if (!reading) {
    throw new ApiError(404, 'Reading not found.');
  }

  return serializeReading(reading);
}

export async function updateReading(userId, id, { date, slot, value }) {
  assertValidReadingId(id);
  const parsedDate = parseUtcDate(date);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.glucoseReading.findFirst({
        where: { id, userId },
      });

      if (!existing) {
        throw new ApiError(404, 'Reading not found.');
      }

      await assertDailyConstraints(tx, userId, parsedDate, slot, id);

      return tx.glucoseReading.update({
        where: { id },
        data: {
          date: parsedDate,
          slot,
          value,
        },
      });
    });

    await invalidateUserReportCache(userId);
    return serializeReading(updated);
  } catch (error) {
    if (error?.code === 'P2002') {
      throw new ApiError(409, `You already have an ${SLOT_LABELS[slot]} reading for this date.`);
    }
    throw error;
  }
}

export async function deleteReading(userId, id) {
  assertValidReadingId(id);

  const result = await prisma.glucoseReading.deleteMany({
    where: { id, userId },
  });

  if (result.count === 0) {
    throw new ApiError(404, 'Reading not found.');
  }

  await invalidateUserReportCache(userId);
}
