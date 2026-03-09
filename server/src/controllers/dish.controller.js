import { Dish } from '../models/dish.model.js';

// GET /api/dishes
export async function listDishes(req, res) {
  try {
    const { restaurantId } = req.user;
    const dishes = await Dish.find({
      restaurant: restaurantId,
      isActive: true,
    }).sort({ name: 1 });

    return res.json({ items: dishes });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List dishes error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/dishes
export async function createDish(req, res) {
  try {
    const { restaurantId } = req.user;
    const { name, price, channel = 'KITCHEN' } = req.body || {};

    if (!name || price == null) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    const dish = await Dish.create({
      restaurant: restaurantId,
      name,
      price,
      channel,
    });

    return res.status(201).json(dish);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create dish error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


