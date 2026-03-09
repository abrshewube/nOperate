import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import {
  restaurantOverview,
  staffAttendanceMetrics,
} from '../controllers/metrics.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

router.get(
  '/restaurant/overview',
  authenticate,
  requireRole(
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
  ),
  restaurantOverview,
);

router.get(
  '/restaurant/attendance',
  authenticate,
  requireRole(
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
  ),
  staffAttendanceMetrics,
);

export default router;


