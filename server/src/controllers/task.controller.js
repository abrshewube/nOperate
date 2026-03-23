import { startOfDay, endOfDay } from 'date-fns';
import { Task, TASK_STATUS } from '../models/task.model.js';
import { Restaurant } from '../models/restaurant.model.js';
import { User } from '../models/user.model.js';
import { generateDailyTasksFromTemplates } from './taskTemplate.controller.js';
import { evaluateGeofenceMatch } from '../utils/geofence.js';

// GET /api/tasks/my?date=YYYY-MM-DD
export async function listMyTasks(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const { date, category } = req.query;

    const targetDate = date ? new Date(date) : new Date();
    const from = startOfDay(targetDate);
    const to = endOfDay(targetDate);

    // Auto-generate tasks from templates for this date (only once per day)
    await generateDailyTasksFromTemplates(restaurantId, targetDate);

    const query = {
      restaurant: restaurantId,
      assignedTo: userId,
      scheduledFor: { $gte: from, $lte: to },
    };

    if (category) {
      query.category = category;
    }

    const tasks = await Task.find(query).sort({ category: 1, createdAt: 1 });

    return res.json({ items: tasks });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List my tasks error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/tasks/management - list tasks for a given role/category (today), for QR setup
export async function listTasksForRole(req, res) {
  try {
    const { restaurantId } = req.user;
    const { role, category, date } = req.query;

    const targetDate = date ? new Date(date) : new Date();
    const from = startOfDay(targetDate);
    const to = endOfDay(targetDate);

    const userQuery = {
      restaurant: restaurantId,
      isActive: true,
    };
    if (role) {
      userQuery.role = role;
    }

    const users = await User.find(userQuery).select('id fullName role');
    const userIds = users.map((u) => u.id);

    const taskQuery = {
      restaurant: restaurantId,
      assignedTo: { $in: userIds },
      scheduledFor: { $gte: from, $lte: to },
      requiresQrScan: true,
    };

    if (category) {
      taskQuery.category = category;
    }

    const tasks = await Task.find(taskQuery)
      .sort({ category: 1, title: 1 })
      .select('title description category qrDueTime assignedTo');

    const userById = new Map(users.map((u) => [String(u.id), u]));

    const items = tasks.map((t) => {
      const assignee = userById.get(String(t.assignedTo));
      return {
        id: t.id,
        title: t.title,
        description: t.description,
        category: t.category,
        qrDueTime: t.qrDueTime,
        assigneeName: assignee?.fullName || null,
        assigneeRole: assignee?.role || null,
      };
    });

    return res.json({ items });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List tasks for role error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/tasks/:id - details for a single task (for current user)
export async function getMyTaskById(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const { id } = req.params;

    const task = await Task.findOne({
      _id: id,
      restaurant: restaurantId,
      assignedTo: userId,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    return res.json({
      id: task.id,
      title: task.title,
      description: task.description,
      category: task.category,
      requiresQrScan: task.requiresQrScan,
      status: task.status,
      completedAt: task.completedAt,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Get task by id error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/tasks/:id/complete
export async function completeTask(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const { id } = req.params;
    const { latitude, longitude, accuracyMeters } = req.body || {};

    const task = await Task.findOne({
      _id: id,
      restaurant: restaurantId,
      assignedTo: userId,
    });

    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    // If this task is configured for QR/on-site verification, enforce location
    if (task.requiresQrScan) {
      const restaurant = await Restaurant.findById(restaurantId);

      const centerLat = Number(restaurant?.geofenceCenter?.lat);
      const centerLng = Number(restaurant?.geofenceCenter?.lng);
      const radiusM = Number(restaurant?.geofenceRadiusMeters);
      const hasGeofence =
        restaurant &&
        restaurant.geofenceEnabled &&
        restaurant.geofenceCenter &&
        Number.isFinite(centerLat) &&
        Number.isFinite(centerLng) &&
        Number.isFinite(radiusM) &&
        radiusM > 0;

      if (hasGeofence) {
        if (latitude == null || longitude == null) {
          return res.status(403).json({
            message:
              'Location required to complete this checklist item. Please allow location access and scan the QR code again on-site.',
          });
        }

        const geo = evaluateGeofenceMatch({
          userLat: latitude,
          userLng: longitude,
          centerLat,
          centerLng,
          radiusMeters: radiusM,
          accuracyMeters,
        });

        // eslint-disable-next-line no-console
        console.log('[tasks/complete geofence]', {
          taskId: task.id,
          distanceMeters: Number.isFinite(geo.dist) ? Math.round(geo.dist * 10) / 10 : geo.dist,
          allowedMeters: Number.isFinite(geo.allowed) ? Math.round(geo.allowed * 10) / 10 : geo.allowed,
          configuredRadiusMeters: radiusM,
          slackMeters: geo.slackMeters,
          accuracyReportedMeters: accuracyMeters,
          accuracyBufferAppliedMeters: geo.accuracyBufferMeters,
          center: { lat: centerLat, lng: centerLng },
          user: { lat: geo.userLat, lng: geo.userLng },
          ok: geo.ok,
          reason: geo.reason,
        });

        if (!geo.ok) {
          return res.status(403).json({
            message:
              'You are outside the allowed area to complete this checklist item. Please move closer to the restaurant and try again.',
          });
        }
      }
    }

    task.status = TASK_STATUS.COMPLETED;
    task.completedAt = new Date();
    await task.save();

    return res.json({
      id: task.id,
      status: task.status,
      completedAt: task.completedAt,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Complete task error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


