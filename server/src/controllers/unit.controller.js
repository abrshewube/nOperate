import { Unit } from '../models/unit.model.js';

export async function listUnits(req, res) {
  try {
    const { restaurantId } = req.user;
    const units = await Unit.find({
      restaurant: restaurantId,
      isActive: true,
    })
      .sort({ name: 1 })
      .lean();

    return res.json({ units });
  } catch (err) {
    console.error('List units error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createUnit(req, res) {
  try {
    const { restaurantId } = req.user;
    const { name, symbol } = req.body || {};

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const unit = await Unit.create({
      restaurant: restaurantId,
      name: name.trim(),
      symbol: symbol ? symbol.trim() : name.trim(),
    });

    return res.status(201).json(unit);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'A unit with this name already exists' });
    }
    console.error('Create unit error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}
