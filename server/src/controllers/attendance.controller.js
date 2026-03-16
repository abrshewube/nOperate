import { startOfDay } from 'date-fns';
import { Attendance } from '../models/attendance.model.js';
import { Restaurant } from '../models/restaurant.model.js';

function getShiftDate() {
  return startOfDay(new Date());
}

function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== 'string' || !timeStr.includes(':')) return null;
  const [hStr, mStr] = timeStr.split(':');
  const hours = Number.parseInt(hStr, 10);
  const minutes = Number.parseInt(mStr, 10);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

// POST /api/attendance/check-in
export async function checkIn(req, res) {
  try {
    const { restaurantId, id: userId, role } = req.user;
    const shiftDate = getShiftDate();

    const existing = await Attendance.findOne({
      restaurant: restaurantId,
      user: userId,
      shiftDate,
    });

    if (existing?.checkInAt) {
      return res.status(400).json({ message: 'Already checked in for today' });
    }

    const now = new Date();

    const record =
      existing ||
      new Attendance({
        restaurant: restaurantId,
        user: userId,
        shiftDate,
      });

    record.checkInAt = now;

    // Compute lateness based on planned shift start for this role (if configured)
    const restaurant = await Restaurant.findById(restaurantId).select(
      'roleShiftSettings',
    );

    const roleSettings =
      restaurant?.roleShiftSettings?.find((s) => s.role === role) || null;

    const plannedStartMinutes = roleSettings
      ? parseTimeToMinutes(roleSettings.checkInTime)
      : null;

    if (plannedStartMinutes != null) {
      const scheduledStart = new Date(shiftDate);
      scheduledStart.setMinutes(plannedStartMinutes, 0, 0);

      const diffMs = now.getTime() - scheduledStart.getTime();
      const lateMinutes = diffMs > 0 ? Math.floor(diffMs / 60000) : 0;

      record.wasLate = lateMinutes > 0;
      record.lateMinutes = lateMinutes;
    }

    await record.save();

    return res.status(201).json({
      id: record.id,
      checkInAt: record.checkInAt,
      wasLate: record.wasLate,
      lateMinutes: record.lateMinutes,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Check-in error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/attendance/check-out
export async function checkOut(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const shiftDate = getShiftDate();

    const record = await Attendance.findOne({
      restaurant: restaurantId,
      user: userId,
      shiftDate,
    });

    if (!record || !record.checkInAt) {
      return res
        .status(400)
        .json({ message: 'No check-in found for today. Please check in first.' });
    }

    if (record.checkOutAt) {
      return res.status(400).json({ message: 'Already checked out for today' });
    }

    record.checkOutAt = new Date();
    await record.save();

    return res.json({ id: record.id, checkOutAt: record.checkOutAt });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Check-out error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/attendance/my
export async function listMyAttendance(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;

    const records = await Attendance.find({
      restaurant: restaurantId,
      user: userId,
    })
      .sort({ shiftDate: -1 })
      .limit(30);

    return res.json({ items: records });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List attendance error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


