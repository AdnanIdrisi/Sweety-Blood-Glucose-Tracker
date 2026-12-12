import prisma from '../config/database.js';
import { getTodayUtcDateString, parseUtcDate } from '../utils/dateUtils.js';

export async function findPatientsNeedingReminder(dateStr = getTodayUtcDateString()) {
  const targetDate = parseUtcDate(dateStr);

  const patients = await prisma.user.findMany({
    where: { role: 'PATIENT' },
    select: {
      id: true,
      name: true,
      email: true,
      _count: {
        select: {
          readings: {
            where: { date: targetDate },
          },
        },
      },
    },
  });

  return patients
    .filter((patient) => patient._count.readings < 4)
    .map((patient) => ({
      userId: patient.id,
      name: patient.name,
      email: patient.email,
      readingsCount: patient._count.readings,
      remaining: 4 - patient._count.readings,
    }));
}

export async function processDailyReminders(data = {}, logger = console) {
  const dateStr = data?.date || getTodayUtcDateString();
  const patients = await findPatientsNeedingReminder(dateStr);

  for (const patient of patients) {
    logger.info(
      `[Reminder] ${patient.name} (${patient.email}) has ${patient.readingsCount}/4 readings on ${dateStr} (${patient.remaining} remaining).`
    );
  }

  return {
    date: dateStr,
    remindersSent: patients.length,
    patients,
  };
}
