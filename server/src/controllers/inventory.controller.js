import { InventoryItem } from '../models/inventoryItem.model.js';

// GET /api/inventory-items
export async function listInventoryItems(req, res) {
  try {
    const { restaurantId } = req.user;

    const items = await InventoryItem.find({
      restaurant: restaurantId,
      isActive: true,
    }).sort({ name: 1 });

    return res.json({ items });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List inventory items error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/inventory-items
export async function createInventoryItem(req, res) {
  try {
    const { restaurantId } = req.user;
    const { name, unit = 'unit', stockQuantity, notes } = req.body || {};

    if (!name) {
      return res.status(400).json({ message: 'Name is required' });
    }

    const item = await InventoryItem.create({
      restaurant: restaurantId,
      name,
      unit: unit || 'unit',
      stockQuantity: stockQuantity != null ? Number(stockQuantity) : 0,
      notes,
    });

    return res.status(201).json(item);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create inventory item error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/inventory-items/:id
export async function updateInventoryItem(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { name, unit, stockQuantity, notes, isActive } = req.body || {};

    const item = await InventoryItem.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    if (name !== undefined) item.name = name;
    if (unit !== undefined) item.unit = unit || 'unit';
    if (stockQuantity !== undefined) {
      const qty = Number(stockQuantity);
      if (Number.isNaN(qty) || qty < 0) {
        return res
          .status(400)
          .json({ message: 'Stock quantity must be a non-negative number' });
      }
      item.stockQuantity = qty;
    }
    if (notes !== undefined) item.notes = notes;
    if (isActive !== undefined) item.isActive = Boolean(isActive);

    await item.save();

    return res.json(item);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update inventory item error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/inventory-items/:id/adjust-stock
export async function adjustInventoryStock(req, res) {
  try {
    const { restaurantId } = req.user;
    const { id } = req.params;
    const { delta } = req.body || {};

    const amount = Number(delta);
    if (!Number.isFinite(amount)) {
      return res.status(400).json({ message: 'delta must be a number' });
    }

    const item = await InventoryItem.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    const nextQty = (item.stockQuantity || 0) + amount;
    if (nextQty < 0) {
      return res
        .status(400)
        .json({ message: 'Cannot reduce stock below zero' });
    }

    item.stockQuantity = nextQty;
    await item.save();

    return res.json({
      id: item.id,
      stockQuantity: item.stockQuantity,
      unit: item.unit,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Adjust inventory stock error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}



