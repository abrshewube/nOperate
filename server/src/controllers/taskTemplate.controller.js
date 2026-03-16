import { TaskTemplate } from '../models/taskTemplate.model.js';
import { Task, TASK_STATUS } from '../models/task.model.js';
import { startOfDay, endOfDay } from 'date-fns';
import { User } from '../models/user.model.js';

// GET /api/task-templates - List all templates for a restaurant (management only)
export async function listTemplates(req, res) {
  try {
    const { restaurantId } = req.user;
    const { category, role } = req.query;

    const query = {
      restaurant: restaurantId,
      isActive: true,
    };

    if (category) {
      query.category = category;
    }

    if (role) {
      query.assignedToRole = role;
    }

    const templates = await TaskTemplate.find(query)
      .populate('createdBy', 'fullName username')
      .sort({ category: 1, assignedToRole: 1, createdAt: 1 });

    return res.json({ items: templates });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List templates error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/task-templates - Create a new task template
export async function createTemplate(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const { title, description, category, assignedToRole, requiresQrScan, qrDueTime } =
      req.body;

    if (!title || !category || !assignedToRole) {
      return res.status(400).json({
        message: 'Title, category, and assignedToRole are required.',
      });
    }

    const template = new TaskTemplate({
      restaurant: restaurantId,
      title,
      description,
      category,
      assignedToRole,
      requiresQrScan: Boolean(requiresQrScan),
      qrDueTime: typeof qrDueTime === 'string' ? qrDueTime : undefined,
      createdBy: userId,
    });

    await template.save();
    await template.populate('createdBy', 'fullName username');

    return res.status(201).json(template);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create template error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/task-templates/:id - Update a task template
export async function updateTemplate(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const {
      title,
      description,
      category,
      assignedToRole,
      isActive,
      requiresQrScan,
      qrDueTime,
    } = req.body;

    const template = await TaskTemplate.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    if (title !== undefined) template.title = title;
    if (description !== undefined) template.description = description;
    if (category !== undefined) template.category = category;
    if (assignedToRole !== undefined) template.assignedToRole = assignedToRole;
    if (requiresQrScan !== undefined) template.requiresQrScan = Boolean(requiresQrScan);
    if (qrDueTime !== undefined) {
      template.qrDueTime = typeof qrDueTime === 'string' ? qrDueTime : undefined;
    }
    if (isActive !== undefined) template.isActive = isActive;

    await template.save();
    await template.populate('createdBy', 'fullName username');

    return res.json(template);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update template error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// DELETE /api/task-templates/:id - Delete a task template
export async function deleteTemplate(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const template = await TaskTemplate.findOneAndDelete({
      _id: id,
      restaurant: restaurantId,
    });

    if (!template) {
      return res.status(404).json({ message: 'Template not found' });
    }

    return res.json({ message: 'Template deleted successfully' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Delete template error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// Helper function to generate daily tasks from templates
export async function generateDailyTasksFromTemplates(restaurantId, targetDate) {
  const from = startOfDay(targetDate);
  const to = endOfDay(targetDate);

  // Get all active templates for this restaurant
  const templates = await TaskTemplate.find({
    restaurant: restaurantId,
    isActive: true,
  });

  // Get all users with their roles
  const users = await User.find({
    restaurant: restaurantId,
    isActive: true,
  });

  // Group users by role
  const usersByRole = {};
  users.forEach((user) => {
    if (!usersByRole[user.role]) {
      usersByRole[user.role] = [];
    }
    usersByRole[user.role].push(user);
  });

  const generatedTasks = [];

  // For each template, create tasks for all users with matching role
  for (const template of templates) {
    const matchingUsers = usersByRole[template.assignedToRole] || [];

    for (const user of matchingUsers) {
      // Check if task already exists for this user, template, and date
      const existingTask = await Task.findOne({
        restaurant: restaurantId,
        assignedTo: user._id,
        category: template.category,
        scheduledFor: { $gte: from, $lte: to },
        title: template.title, // Match by title to identify template-generated tasks
      });

      // Only create if it doesn't exist
      if (!existingTask) {
        const task = new Task({
          restaurant: restaurantId,
          assignedTo: user._id,
          title: template.title,
          description: template.description,
          category: template.category,
          requiresQrScan: Boolean(template.requiresQrScan),
          qrDueTime: template.qrDueTime,
          status: TASK_STATUS.PENDING,
          scheduledFor: targetDate,
          createdBy: template.createdBy,
        });

        await task.save();
        generatedTasks.push(task);
      }
    }
  }

  return generatedTasks;
}

