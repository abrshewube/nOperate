import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { listMyTasks, getMyTaskById, completeTask } from '../controllers/task.controller.js';

const router = Router();

router.use(authenticate);

router.get('/my', listMyTasks);
router.get('/:id', getMyTaskById);
router.patch('/:id/complete', completeTask);

export default router;


