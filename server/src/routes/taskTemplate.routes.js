import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  listTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from '../controllers/taskTemplate.controller.js';

const router = Router();

router.use(authenticate);

// All template management routes require management roles
router.get(
  '/',
  requireRole(
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
  ),
  listTemplates,
);

router.post(
  '/',
  requireRole(
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
  ),
  createTemplate,
);

router.patch(
  '/:id',
  requireRole(
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
  ),
  updateTemplate,
);

router.delete(
  '/:id',
  requireRole(
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
  ),
  deleteTemplate,
);

export default router;

