import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { USER_ROLES } from '../models/user.model.js';
import {
  listBranches,
  addBranch,
  getGeofenceSettings,
  updateGeofenceSettings,
} from '../controllers/restaurant.controller.js';

const router = Router();

router.use(
  authenticate,
  requireRole(
    USER_ROLES.EXECUTIVE,
    USER_ROLES.RESTAURANT_OWNER,
    USER_ROLES.RESTAURANT_MANAGER,
  ),
);

router.get('/me/branches', listBranches);
router.post('/me/branches', addBranch);

// Geofencing settings for the current restaurant
router.get('/me/geofence', getGeofenceSettings);
router.put('/me/geofence', updateGeofenceSettings);

export default router;


