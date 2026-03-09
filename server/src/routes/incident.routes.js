import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import {
  createIncident,
  listMyIncidents,
} from '../controllers/incident.controller.js';

const router = Router();

router.use(authenticate);

router.post('/', createIncident);
router.get('/my', listMyIncidents);

export default router;


