import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import {
  bootstrapRestaurant,
  login,
  createUser,
  me,
} from '../controllers/auth.controller.js';
import { USER_ROLES } from '../models/user.model.js';

const router = Router();

router.post('/bootstrap-restaurant', bootstrapRestaurant);
router.post('/login', login);
router.get('/me', authenticate, me);

router.post(
  '/create-user',
  authenticate,
  requireRole(
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
  ),
  createUser,
);

export default router;


