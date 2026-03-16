import { Incident } from '../models/incident.model.js';
import { USER_ROLES } from '../models/user.model.js';

// POST /api/incidents
export async function createIncident(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const {
      type,
      description,
      anonymous = false,
      severity = 'low',
      photoUrl,
      reportedToRole,
    } = req.body || {};

    if (!type || !description) {
      return res.status(400).json({ message: 'Type and description are required' });
    }

    let finalReportedToRole;
    if (reportedToRole && Object.values(USER_ROLES).includes(reportedToRole)) {
      finalReportedToRole = reportedToRole;
    }

    const incident = await Incident.create({
      restaurant: restaurantId,
      reportedBy: userId,
      type,
      description,
      anonymous,
      severity,
      photoUrl,
      reportedToRole: finalReportedToRole,
    });

    return res.status(201).json({
      id: incident.id,
      createdAt: incident.createdAt,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create incident error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/incidents/my
export async function listMyIncidents(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;

    const incidents = await Incident.find({
      restaurant: restaurantId,
      reportedBy: userId,
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({ items: incidents });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List incidents error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


