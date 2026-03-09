import { Restaurant } from '../models/restaurant.model.js';

// GET /api/restaurants/me/branches
export async function listBranches(req, res) {
  try {
    const { restaurantId } = req.user;
    const restaurant = await Restaurant.findById(restaurantId).select(
      'branches name code',
    );

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    return res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        code: restaurant.code,
      },
      branches: restaurant.branches || [],
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List branches error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/restaurants/me/branches
export async function addBranch(req, res) {
  try {
    const { restaurantId } = req.user;
    const { name, location } = req.body || {};

    if (!name) {
      return res.status(400).json({ message: 'Branch name is required' });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    restaurant.branches.push({ name, location });
    await restaurant.save();

    const branch = restaurant.branches[restaurant.branches.length - 1];

    return res.status(201).json({
      id: branch.id,
      name: branch.name,
      location: branch.location,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Add branch error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


