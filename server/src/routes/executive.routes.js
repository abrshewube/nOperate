import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import { networkOverview } from '../controllers/executive.controller.js';

const router = Router();

router.get(
  '/overview',
  authenticate,
  requireRole(USER_ROLES.EXECUTIVE, USER_ROLES.RESTAURANT_OWNER),
  networkOverview,
);

export default router;


