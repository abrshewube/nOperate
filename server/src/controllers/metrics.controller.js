import { startOfDay, endOfDay, subDays } from 'date-fns';
import { Order, ORDER_STATUS } from '../models/order.model.js';
import { Task, TASK_STATUS } from '../models/task.model.js';
import { Attendance } from '../models/attendance.model.js';
import { Incident } from '../models/incident.model.js';
import { User } from '../models/user.model.js';
import { Dish } from '../models/dish.model.js';
import { InventoryItem } from '../models/inventoryItem.model.js';

// GET /api/metrics/restaurant/overview
export async function restaurantOverview(req, res) {
  try {
    const { restaurantId } = req.user;

    const today = new Date();
    const startToday = startOfDay(today);
    const endToday = endOfDay(today);
    const sevenDaysAgo = subDays(startToday, 6);

    const [
      staffCount,
      activeOrders,
      completedTasksToday,
      attendanceToday,
      incidentsToday,
      ordersReady,
      ordersInPrep,
      tasksPendingToday,
      menuItemsCount,
      materialsCount,
      lowStockDishes,
      lowStockMaterials,
    ] = await Promise.all([
      User.countDocuments({ restaurant: restaurantId, isActive: true }),
      Order.countDocuments({
        restaurant: restaurantId,
        status: { $ne: ORDER_STATUS.SERVED },
      }),
      Task.countDocuments({
        restaurant: restaurantId,
        status: TASK_STATUS.COMPLETED,
        completedAt: { $gte: startToday, $lte: endToday },
      }),
      Attendance.countDocuments({
        restaurant: restaurantId,
        shiftDate: { $gte: startToday, $lte: endToday },
      }),
      Incident.countDocuments({
        restaurant: restaurantId,
        createdAt: { $gte: startToday, $lte: endToday },
      }),
      Order.countDocuments({
        restaurant: restaurantId,
        status: ORDER_STATUS.READY,
      }),
      Order.countDocuments({
        restaurant: restaurantId,
        status: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.IN_PROGRESS] },
      }),
      Task.countDocuments({
        restaurant: restaurantId,
        status: TASK_STATUS.PENDING,
        scheduledFor: { $gte: startToday, $lte: endToday },
      }),
      Dish.countDocuments({ restaurant: restaurantId, isActive: true }),
      InventoryItem.countDocuments({ restaurant: restaurantId, isActive: true }),
      Dish.countDocuments({
        restaurant: restaurantId,
        isActive: true,
        stockQuantity: { $lt: 5 },
      }),
      InventoryItem.countDocuments({
        restaurant: restaurantId,
        isActive: true,
        stockQuantity: { $lt: 5 },
      }),
    ]);

    const revenueAgg = await Order.aggregate([
      {
        $match: {
          restaurant: restaurantId,
          status: ORDER_STATUS.SERVED,
          servedAt: { $gte: startToday, $lte: endToday },
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: { $ifNull: ['$totalPrice', 0] } },
        },
      },
    ]);
    const revenueToday = revenueAgg[0]?.total ?? 0;

    const incidentsLast7 = await Incident.aggregate([
      {
        $match: {
          restaurant: restaurantId,
          createdAt: { $gte: sevenDaysAgo, $lte: endToday },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return res.json({
      staffCount,
      activeOrders,
      completedTasksToday,
      attendanceToday,
      incidentsToday,
      incidentsLast7,
      ordersReady,
      ordersInPrep,
      tasksPendingToday,
      menuItemsCount,
      materialsCount,
      lowStockDishes,
      lowStockMaterials,
      revenueToday,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Metrics overview error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/metrics/restaurant/attendance
export async function staffAttendanceMetrics(req, res) {
  try {
    const { restaurantId } = req.user;
    const days = Number.parseInt(req.query.days || '7', 10);
    const clampedDays = Number.isFinite(days) && days > 0 && days <= 31 ? days : 7;

    const today = new Date();
    const startDate = subDays(startOfDay(today), clampedDays - 1);
    const endDate = endOfDay(today);

    const [staff, records] = await Promise.all([
      User.find({ restaurant: restaurantId, isActive: true }).select(
        'fullName role',
      ),
      Attendance.find({
        restaurant: restaurantId,
        shiftDate: { $gte: startDate, $lte: endDate },
      }).select('user shiftDate checkInAt checkOutAt wasLate lateMinutes'),
    ]);

    const dates = [];
    for (let i = 0; i < clampedDays; i += 1) {
      const d = subDays(startOfDay(today), clampedDays - 1 - i);
      dates.push(d.toISOString().slice(0, 10));
    }

    const byUser = new Map(
      staff.map((s) => [String(s._id), { id: String(s._id), fullName: s.fullName, role: s.role }]),
    );

    const attendanceByUser = new Map();
    records.forEach((r) => {
      const userId = String(r.user);
      const dateKey = r.shiftDate.toISOString().slice(0, 10);
      if (!attendanceByUser.has(userId)) {
        attendanceByUser.set(userId, new Map());
      }
      attendanceByUser.get(userId).set(dateKey, r);
    });

    const staffSummaries = [];
    byUser.forEach((userMeta, userId) => {
      const daily = dates.map((dateKey) => {
        const rec = attendanceByUser.get(userId)?.get(dateKey);
        return {
          date: dateKey,
          present: Boolean(rec?.checkInAt),
          late: Boolean(rec?.wasLate),
        };
      });

      const presentCount = daily.filter((d) => d.present).length;

      staffSummaries.push({
        ...userMeta,
        daily,
        presentCount,
      });
    });

    const perDayCounts = dates.map((dateKey) => ({
      date: dateKey,
      present: staffSummaries.reduce(
        (sum, s) =>
          sum +
          (s.daily.find((d) => d.date === dateKey && d.present) ? 1 : 0),
        0,
      ),
    }));

    return res.json({
      days: clampedDays,
      from: startDate,
      to: endDate,
      staff: staffSummaries,
      perDayCounts,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Staff attendance metrics error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


