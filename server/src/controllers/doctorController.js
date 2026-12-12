import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertPatientAssigned,
  assignPatientByEmail,
  listAssignedPatients,
  unassignPatient,
} from '../services/doctorService.js';
import {
  getDailyReport,
  getMonthlyTrend,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportService.js';

export const getPatients = asyncHandler(async (req, res) => {
  const patients = await listAssignedPatients(req.user.id);

  res.status(200).json({
    success: true,
    data: { patients },
  });
});

export const assignPatient = asyncHandler(async (req, res) => {
  const patient = await assignPatientByEmail(req.user.id, req.body?.email);

  res.status(201).json({
    success: true,
    message: 'Patient assigned successfully',
    data: { patient },
  });
});

export const removePatient = asyncHandler(async (req, res) => {
  await unassignPatient(req.user.id, req.params.patientId);

  res.status(200).json({
    success: true,
    message: 'Patient unassigned successfully',
  });
});

export const getPatientDailyReport = asyncHandler(async (req, res) => {
  await assertPatientAssigned(req.user.id, req.params.patientId);
  const report = await getDailyReport(req.params.patientId, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const getPatientMonthToDateReport = asyncHandler(async (req, res) => {
  await assertPatientAssigned(req.user.id, req.params.patientId);
  const report = await getMonthToDateReport(req.params.patientId, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const getPatientPreviousMonthReport = asyncHandler(async (req, res) => {
  await assertPatientAssigned(req.user.id, req.params.patientId);
  const report = await getPreviousMonthReport(req.params.patientId, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const getPatientMonthlyTrend = asyncHandler(async (req, res) => {
  await assertPatientAssigned(req.user.id, req.params.patientId);
  const trend = await getMonthlyTrend(req.params.patientId, req.query.month);

  res.status(200).json({
    success: true,
    data: trend,
  });
});
