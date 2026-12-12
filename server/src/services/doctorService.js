import prisma from '../config/database.js';
import ApiError from '../utils/ApiError.js';
import { isValidUuid } from '../validators/readingValidator.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function listAssignedPatients(doctorId) {
  const assignments = await prisma.doctorPatient.findMany({
    where: { doctorId },
    orderBy: { createdAt: 'desc' },
    include: {
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return assignments.map((item) => ({
    id: item.patient.id,
    name: item.patient.name,
    email: item.patient.email,
    assignedAt: item.createdAt,
  }));
}

export async function assignPatientByEmail(doctorId, rawEmail) {
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new ApiError(400, 'Please enter a valid patient email address.');
  }

  const patient = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!patient) {
    throw new ApiError(404, 'Patient account not found.');
  }

  if (patient.role !== 'PATIENT') {
    throw new ApiError(400, 'Only patient accounts can be assigned to a doctor.');
  }

  const existing = await prisma.doctorPatient.findUnique({
    where: {
      doctorId_patientId: {
        doctorId,
        patientId: patient.id,
      },
    },
  });

  if (existing) {
    throw new ApiError(409, 'Patient is already assigned to you.');
  }

  const assignment = await prisma.doctorPatient.create({
    data: {
      doctorId,
      patientId: patient.id,
    },
  });

  return {
    id: patient.id,
    name: patient.name,
    email: patient.email,
    assignedAt: assignment.createdAt,
  };
}

export async function unassignPatient(doctorId, patientId) {
  if (!isValidUuid(patientId)) {
    throw new ApiError(400, 'Invalid patient ID.');
  }

  const result = await prisma.doctorPatient.deleteMany({
    where: {
      doctorId,
      patientId,
    },
  });

  if (result.count === 0) {
    throw new ApiError(404, 'Patient assignment not found.');
  }
}

export async function assertPatientAssigned(doctorId, patientId) {
  if (!isValidUuid(patientId)) {
    throw new ApiError(400, 'Invalid patient ID.');
  }

  const assignment = await prisma.doctorPatient.findUnique({
    where: {
      doctorId_patientId: {
        doctorId,
        patientId,
      },
    },
    include: {
      patient: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  if (!assignment) {
    throw new ApiError(403, 'This patient is not assigned to you.');
  }

  return assignment.patient;
}
