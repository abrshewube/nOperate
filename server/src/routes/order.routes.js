import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  createOrder,
  listBarQueue,
  listKitchenQueue,
  listWaiterActiveOrders,
  updateOrderStatus,
  getSalesAnalytics,
} from '../controllers/order.controller.js';

const router = Router();

router.get(
  '/analytics/sales',
  authenticate,
  requireRole(
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
  getSalesAnalytics,
);

router.post(
  '/',
  authenticate,
  requireRole(USER_ROLES.WAITER, USER_ROLES.RESTAURANT_MANAGER),
  createOrder,
);

router.get(
  '/waiter/active',
  authenticate,
  requireRole(USER_ROLES.WAITER, USER_ROLES.RESTAURANT_MANAGER),
  listWaiterActiveOrders,
);

router.get(
  '/kitchen',
  authenticate,
  requireRole(USER_ROLES.CHEF, USER_ROLES.KITCHEN_MANAGER),
  listKitchenQueue,
);

router.get(
  '/bar',
  authenticate,
  requireRole(USER_ROLES.BARISTA),
  listBarQueue,
);

router.patch(
  '/:id/status',
  authenticate,
  requireRole(
    USER_ROLES.WAITER,
    USER_ROLES.BARISTA,
    USER_ROLES.CHEF,
    USER_ROLES.KITCHEN_MANAGER,
  ),
  updateOrderStatus,
);

export default router;


