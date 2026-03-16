import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  listInventoryItems,
  createInventoryItem,
  updateInventoryItem,
  adjustInventoryStock,
} from '../controllers/inventory.controller.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  listInventoryItems,
);

router.post(
  '/',
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  createInventoryItem,
);

router.patch(
  '/:id',
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  updateInventoryItem,
);

router.patch(
  '/:id/adjust-stock',
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  adjustInventoryStock,
);

export default router;



