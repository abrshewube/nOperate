import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  checkIn,
  checkOut,
  listMyAttendance,
} from '../controllers/attendance.controller.js';

const router = Router();

router.use(authenticate);

router.post('/check-in', checkIn);
router.post('/check-out', checkOut);
router.get('/my', listMyAttendance);

export default router;


