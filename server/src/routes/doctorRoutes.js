import { Router } from 'express';
import {
  assignPatient,
  getPatientDailyReport,
  getPatientMonthlyTrend,
  getPatientMonthToDateReport,
  getPatientPreviousMonthReport,
  getPatients,
  removePatient,
} from '../controllers/doctorController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth, requireRole('DOCTOR'));

router.get('/patients', getPatients);
router.post('/patients', assignPatient);
router.delete('/patients/:patientId', removePatient);

router.get('/patients/:patientId/reports/daily', getPatientDailyReport);
router.get('/patients/:patientId/reports/month-to-date', getPatientMonthToDateReport);
router.get('/patients/:patientId/reports/previous-month', getPatientPreviousMonthReport);
router.get('/patients/:patientId/reports/monthly-trend', getPatientMonthlyTrend);

export default router;
