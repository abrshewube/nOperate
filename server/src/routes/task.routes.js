import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  listMyTasks,
  getMyTaskById,
  completeTask,
  listTasksForRole,
} from '../controllers/task.controller.js';

const router = Router();

router.use(authenticate);

router.get('/my', listMyTasks);
router.get('/:id', getMyTaskById);
router.patch('/:id/complete', completeTask);

// Management endpoint: list tasks for a given role/category (for QR setup)
router.get(
  '/management',
  requireRole(
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
  ),
  listTasksForRole,
);

export default router;


