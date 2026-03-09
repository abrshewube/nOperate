import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  listStaff,
  getStaffMember,
  updateStaffMember,
  softDeleteStaffMember,
} from '../controllers/staff.controller.js';

const router = Router();

router.use(
  authenticate,
  requireRole(
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
    USER_ROLES.KITCHEN_MANAGER,
    USER_ROLES.INVENTORY_MANAGER,
  ),
);

router.get('/', listStaff);
router.get('/:id', getStaffMember);
router.patch('/:id', updateStaffMember);
router.delete('/:id', softDeleteStaffMember);

export default router;


