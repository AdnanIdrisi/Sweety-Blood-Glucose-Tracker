import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getDailyReport,
  getMonthlyTrend,
  getMonthToDateReport,
  getPreviousMonthReport,
} from '../services/reportService.js';

export const daily = asyncHandler(async (req, res) => {
  const report = await getDailyReport(req.user.id, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const monthToDate = asyncHandler(async (req, res) => {
  const report = await getMonthToDateReport(req.user.id, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const previousMonth = asyncHandler(async (req, res) => {
  const report = await getPreviousMonthReport(req.user.id, req.query.date);

  res.status(200).json({
    success: true,
    data: report,
  });
});

export const monthlyTrend = asyncHandler(async (req, res) => {
  const trend = await getMonthlyTrend(req.user.id, req.query.month);

  res.status(200).json({
    success: true,
    data: trend,
  });
});
