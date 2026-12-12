import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEMO_USER = {
  name: 'Demo Patient',
  email: 'demo@sweety.app',
  password: 'Demo@1234',
  role: 'PATIENT',
};

const DEMO_DOCTOR = {
  name: 'Dr. Meera Patel',
  email: 'doctor@sweety.app',
  password: 'Doctor@1234',
  role: 'DOCTOR',
};

const SLOTS = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
const BASE_VALUES = {
  MORNING: 98,
  AFTER_BREAKFAST: 132,
  AFTER_LUNCH: 142,
  AFTER_DINNER: 128,
};

function toUtcDate(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day));
}

function buildSampleReadings() {
  const now = new Date();
  const todayUtc = toUtcDate(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const readings = [];

  // Generate 28 days of deterministic readings ending today (spans previous month + current month)
  for (let offset = 27; offset >= 0; offset -= 1) {
    const date = new Date(todayUtc.getTime() - offset * 24 * 60 * 60 * 1000);
    // Vary slots per day while staying <= 4 readings/day
    const slotsForDay = offset % 3 === 0 ? SLOTS.slice(0, 3) : SLOTS;

    slotsForDay.forEach((slot, idx) => {
      const variation = ((offset * 7 + idx * 11) % 25) - 10;
      const value = Math.min(600, Math.max(40, BASE_VALUES[slot] + variation));
      readings.push({ date, slot, value });
    });
  }

  return readings;
}

async function main() {
  const hashedPatientPassword = await bcrypt.hash(DEMO_USER.password, 10);
  const hashedDoctorPassword = await bcrypt.hash(DEMO_DOCTOR.password, 10);

  const user = await prisma.user.upsert({
    where: { email: DEMO_USER.email },
    update: { name: DEMO_USER.name, role: DEMO_USER.role },
    create: {
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: hashedPatientPassword,
      role: DEMO_USER.role,
    },
  });

  const doctor = await prisma.user.upsert({
    where: { email: DEMO_DOCTOR.email },
    update: { name: DEMO_DOCTOR.name, role: DEMO_DOCTOR.role },
    create: {
      name: DEMO_DOCTOR.name,
      email: DEMO_DOCTOR.email,
      password: hashedDoctorPassword,
      role: DEMO_DOCTOR.role,
    },
  });

  await prisma.doctorPatient.upsert({
    where: {
      doctorId_patientId: {
        doctorId: doctor.id,
        patientId: user.id,
      },
    },
    update: {},
    create: {
      doctorId: doctor.id,
      patientId: user.id,
    },
  });

  const sampleReadings = buildSampleReadings().map((item) => ({
    userId: user.id,
    date: item.date,
    slot: item.slot,
    value: item.value,
  }));

  const result = await prisma.glucoseReading.createMany({
    data: sampleReadings,
    skipDuplicates: true,
  });

  const totalForUser = await prisma.glucoseReading.count({
    where: { userId: user.id },
  });

  console.log(
    `Seeded demo patient (${DEMO_USER.email}) & doctor (${DEMO_DOCTOR.email}). Inserted ${result.count} new readings (total for demo patient: ${totalForUser}).`
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
