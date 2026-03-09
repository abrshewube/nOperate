import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { listMyTasks, completeTask } from '../controllers/task.controller.js';

const router = Router();

router.use(authenticate);

router.get('/my', listMyTasks);
router.patch('/:id/complete', completeTask);

export default router;


