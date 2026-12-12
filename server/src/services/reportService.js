import prisma from '../config/database.js';
import { getCachedJson, setCachedJson } from '../config/redis.js';
import ApiError from '../utils/ApiError.js';
import {
  formatUtcDate,
  getMonthRange,
  getMonthStartDateString,
  getPreviousMonthRange,
  getTodayUtcDateString,
  isValidDateString,
  parseUtcDate,
} from '../utils/dateUtils.js';

const MONTH_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

const SLOT_ORDER = {
  MORNING: 1,
  AFTER_BREAKFAST: 2,
  AFTER_LUNCH: 3,
  AFTER_DINNER: 4,
};

function resolveDateParam(dateParam) {
  const dateStr = dateParam ? String(dateParam).trim() : getTodayUtcDateString();
  if (!isValidDateString(dateStr)) {
    throw new ApiError(400, 'Date must be a valid YYYY-MM-DD date.');
  }
  return dateStr;
}

function resolveMonthParam(monthParam) {
  const monthStr = monthParam ? String(monthParam).trim() : getTodayUtcDateString().slice(0, 7);
  if (!MONTH_REGEX.test(monthStr)) {
    throw new ApiError(400, 'Month must be a valid YYYY-MM value.');
  }
  return monthStr;
}

async function getRangeStats(userId, startDateStr, endDateStr) {
  const agg = await prisma.glucoseReading.aggregate({
    where: {
      userId,
      date: {
        gte: parseUtcDate(startDateStr),
        lte: parseUtcDate(endDateStr),
      },
    },
    _max: { value: true },
    _min: { value: true },
    _avg: { value: true },
    _count: { id: true },
  });

  const count = agg._count.id;
  if (count === 0) {
    return {
      highest: null,
      lowest: null,
      average: null,
      count: 0,
    };
  }

  return {
    highest: agg._max.value,
    lowest: agg._min.value,
    average: Number(agg._avg.value.toFixed(1)),
    count,
  };
}

async function withReportCache(cacheKey, loader) {
  const cached = await getCachedJson(cacheKey);
  if (cached !== null) {
    return cached;
  }
  const fresh = await loader();
  await setCachedJson(cacheKey, fresh);
  return fresh;
}

export async function getDailyReport(userId, dateParam) {
  const dateStr = resolveDateParam(dateParam);
  return withReportCache(`reports:${userId}:daily:${dateStr}`, async () => {
    const parsedDate = parseUtcDate(dateStr);

    const [stats, readings] = await Promise.all([
      getRangeStats(userId, dateStr, dateStr),
      prisma.glucoseReading.findMany({
        where: { userId, date: parsedDate },
        select: {
          id: true,
          date: true,
          slot: true,
          value: true,
        },
      }),
    ]);

    readings.sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot]);

    return {
      date: dateStr,
      stats,
      readings: readings.map((r) => ({
        id: r.id,
        date: formatUtcDate(r.date),
        slot: r.slot,
        value: r.value,
      })),
    };
  });
}

export async function getMonthToDateReport(userId, dateParam) {
  const endDate = resolveDateParam(dateParam);
  return withReportCache(`reports:${userId}:month-to-date:${endDate}`, async () => {
    const startDate = getMonthStartDateString(endDate);
    const stats = await getRangeStats(userId, startDate, endDate);

    return {
      range: { startDate, endDate },
      stats,
    };
  });
}

export async function getPreviousMonthReport(userId, dateParam) {
  const dateStr = resolveDateParam(dateParam);
  return withReportCache(`reports:${userId}:previous-month:${dateStr}`, async () => {
    const { startDate, endDate } = getPreviousMonthRange(dateStr);
    const stats = await getRangeStats(userId, startDate, endDate);

    return {
      range: { startDate, endDate },
      stats,
    };
  });
}

export async function getMonthlyTrend(userId, monthParam) {
  const month = resolveMonthParam(monthParam);
  return withReportCache(`reports:${userId}:monthly-trend:${month}`, async () => {
    const { startDate, endDate } = getMonthRange(month);

    const rows = await prisma.glucoseReading.findMany({
      where: {
        userId,
        date: {
          gte: parseUtcDate(startDate),
          lte: parseUtcDate(endDate),
        },
      },
      orderBy: [{ date: 'asc' }],
      select: {
        id: true,
        date: true,
        slot: true,
        value: true,
      },
    });

    const readings = rows
      .map((r) => ({
        id: r.id,
        date: formatUtcDate(r.date),
        slot: r.slot,
        value: r.value,
      }))
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot];
      });

    return {
      month,
      range: { startDate, endDate },
      readings,
    };
  });
}
