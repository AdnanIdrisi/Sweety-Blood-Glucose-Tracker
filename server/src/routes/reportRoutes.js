import { Router } from 'express';
import {
  daily,
  monthlyTrend,
  monthToDate,
  previousMonth,
} from '../controllers/reportController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.get('/daily', daily);
router.get('/month-to-date', monthToDate);
router.get('/previous-month', previousMonth);
router.get('/monthly-trend', monthlyTrend);

export default router;
