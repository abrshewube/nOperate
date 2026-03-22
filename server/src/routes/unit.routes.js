import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import { listUnits, createUnit } from '../controllers/unit.controller.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  listUnits,
);

router.post(
  '/',
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  createUnit,
);

export default router;
