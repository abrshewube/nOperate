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
    const { name, price, channel = 'KITCHEN', stockQuantity } = req.body || {};

    if (!name || price == null) {
      return res.status(400).json({ message: 'Name and price are required' });
    }

    const dish = await Dish.create({
      restaurant: restaurantId,
      name,
      price,
      channel,
      stockQuantity: stockQuantity != null ? Number(stockQuantity) : 0,
    });

    return res.status(201).json(dish);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create dish error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/dishes/:id - update price, stock, or name/channel
export async function updateDish(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { name, price, channel, stockQuantity, isActive } = req.body || {};

    const dish = await Dish.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!dish) {
      return res.status(404).json({ message: 'Item not found' });
    }

    if (name !== undefined) dish.name = name;
    if (price !== undefined) dish.price = Number(price);
    if (channel !== undefined) dish.channel = channel;
    if (stockQuantity !== undefined) {
      const qty = Number(stockQuantity);
      if (Number.isNaN(qty) || qty < 0) {
        return res.status(400).json({ message: 'Stock quantity must be a non-negative number' });
      }
      dish.stockQuantity = qty;
    }
    if (isActive !== undefined) dish.isActive = Boolean(isActive);

    await dish.save();

    return res.json(dish);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update dish error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


