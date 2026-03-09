import { startOfDay } from 'date-fns';
import { Attendance } from '../models/attendance.model.js';

function getShiftDate() {
  return startOfDay(new Date());
}

// POST /api/attendance/check-in
export async function checkIn(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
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
    await record.save();

    return res.status(201).json({ id: record.id, checkInAt: record.checkInAt });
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


