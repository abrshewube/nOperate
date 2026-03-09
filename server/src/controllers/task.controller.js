import { startOfDay, endOfDay } from 'date-fns';
import { Task, TASK_STATUS } from '../models/task.model.js';
import { generateDailyTasksFromTemplates } from './taskTemplate.controller.js';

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

// PATCH /api/tasks/:id/complete
export async function completeTask(req, res) {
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


