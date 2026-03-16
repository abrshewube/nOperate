import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  listBranches,
  addBranch,
  getGeofenceSettings,
  updateGeofenceSettings,
  getShiftSettings,
  updateShiftSettings,
} from '../controllers/restaurant.controller.js';

const router = Router();

router.use(
  authenticate,
  requireRole(
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
    USER_ROLES.RESTAURANT_MANAGER,
    USER_ROLES.SUPERVISOR,
  ),
);

router.get('/me/branches', listBranches);
router.post('/me/branches', addBranch);

// Geofencing settings for the current restaurant
router.get('/me/geofence', getGeofenceSettings);
router.put('/me/geofence', updateGeofenceSettings);

// Planned shift times per role
router.get('/me/shift-settings', getShiftSettings);
router.put('/me/shift-settings', updateShiftSettings);

export default router;


