import { User } from '../models/user.model.js';
import { isValidShiftTimeOrEmpty } from '../utils/shiftTime.js';

// GET /api/staff
export async function listStaff(req, res) {
  try {
    const { restaurantId } = req.user;

    const staff = await User.find({
      restaurant: restaurantId,
    })
      .sort({ createdAt: -1 })
      .select('fullName role branchName isActive createdAt shiftTimeOverride');

    return res.json({ items: staff });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List staff error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/staff/:id
export async function getStaffMember(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const user = await User.findOne({
      _id: id,
      restaurant: restaurantId,
    }).select('fullName role branchName isActive createdAt shiftTimeOverride');

    if (!user) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    return res.json({ item: user });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Get staff error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/staff/:id
// Also supports optional PIN updates by privileged roles.
export async function updateStaffMember(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { fullName, role, branchName, isActive, pin, shiftTimeOverride } =
      req.body || {};

    const user = await User.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!user) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    if (typeof fullName === 'string') user.fullName = fullName;
    if (typeof role === 'string') user.role = role;
    if (typeof branchName === 'string' || branchName === null) {
      user.branchName = branchName;
    }
    if (typeof isActive === 'boolean') user.isActive = isActive;

    if (typeof pin === 'string' && pin.trim() !== '') {
      user.pinHash = await User.hashPin(pin);
    }

    if (shiftTimeOverride !== undefined && shiftTimeOverride !== null) {
      if (typeof shiftTimeOverride !== 'object' || Array.isArray(shiftTimeOverride)) {
        return res.status(400).json({ message: 'shiftTimeOverride must be an object' });
      }
      if (!user.shiftTimeOverride) {
        user.shiftTimeOverride = { checkInTime: '', checkOutTime: '' };
      }
      if ('checkInTime' in shiftTimeOverride) {
        const v = shiftTimeOverride.checkInTime;
        if (typeof v !== 'string') {
          return res.status(400).json({ message: 'checkInTime must be a string' });
        }
        const trimmed = v.trim();
        if (!isValidShiftTimeOrEmpty(trimmed)) {
          return res.status(400).json({ message: 'Invalid check-in time format (use HH:mm)' });
        }
        user.shiftTimeOverride.checkInTime = trimmed;
      }
      if ('checkOutTime' in shiftTimeOverride) {
        const v = shiftTimeOverride.checkOutTime;
        if (typeof v !== 'string') {
          return res.status(400).json({ message: 'checkOutTime must be a string' });
        }
        const trimmed = v.trim();
        if (!isValidShiftTimeOrEmpty(trimmed)) {
          return res.status(400).json({ message: 'Invalid check-out time format (use HH:mm)' });
        }
        user.shiftTimeOverride.checkOutTime = trimmed;
      }
    }

    await user.save();

    return res.json({
      id: user.id,
      fullName: user.fullName,
      role: user.role,
      branchName: user.branchName,
      isActive: user.isActive,
      shiftTimeOverride: user.shiftTimeOverride,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update staff error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// DELETE /api/staff/:id (soft delete -> isActive=false)
export async function softDeleteStaffMember(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;

    const user = await User.findOneAndUpdate(
      { _id: id, restaurant: restaurantId },
      { isActive: false },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    return res.json({
      id: user.id,
      isActive: user.isActive,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Delete staff error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


