import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import { listDishes, createDish } from '../controllers/dish.controller.js';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(
    USER_ROLES.WAITER,
    USER_ROLES.BARISTA,
    USER_ROLES.CHEF,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  listDishes,
);

router.post(
  '/',
  authenticate,
  requireRole(USER_ROLES.KITCHEN_MANAGER, USER_ROLES.RESTAURANT_MANAGER),
  createDish,
);

export default router;


