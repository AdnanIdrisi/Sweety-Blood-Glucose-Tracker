import { Router } from 'express';
import { create, getOne, list, remove, update } from '../controllers/readingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validateMiddleware.js';
import { validateReadingInput } from '../validators/readingValidator.js';

const router = Router();

router.use(requireAuth);

router.post('/', validate(validateReadingInput), create);
router.get('/', list);
router.get('/:id', getOne);
router.put('/:id', validate(validateReadingInput), update);
router.delete('/:id', remove);

export default router;
