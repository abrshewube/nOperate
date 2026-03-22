import { Order, ORDER_CHANNEL, ORDER_STATUS } from '../models/order.model.js';
import { Dish } from '../models/dish.model.js';

// GET /api/orders/analytics/sales - items sold (served orders) for inventory dashboard
export async function getSalesAnalytics(req, res) {
  try {
    const { restaurantId } = req.user;
    const { from, to } = req.query;

    const match = {
      restaurant: restaurantId,
      status: ORDER_STATUS.SERVED,
    };

    if (from || to) {
      match.orderedAt = {};
      if (from) match.orderedAt.$gte = new Date(from);
      if (to) match.orderedAt.$lte = new Date(to);
    }

    const items = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$itemName',
          quantity: { $sum: '$quantity' },
          revenue: { $sum: '$totalPrice' },
          channel: { $first: '$channel' },
        },
      },
      { $sort: { quantity: -1 } },
      {
        $project: {
          itemName: '$_id',
          quantity: 1,
          revenue: 1,
          channel: 1,
          _id: 0,
        },
      },
    ]);

    const totalQuantity = items.reduce((s, i) => s + i.quantity, 0);
    const totalRevenue = items.reduce((s, i) => s + (i.revenue || 0), 0);

    return res.json({
      items,
      summary: { totalQuantity, totalRevenue },
    });
  } catch (err) {
    console.error('Sales analytics error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/orders
export async function createOrder(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const {
      tableNumber,
      guestName,
      itemName,
      dishId,
      quantity = 1,
      channel,
      notes,
    } = req.body || {};

    if (!tableNumber || (!itemName && !dishId) || !channel) {
      return res
        .status(400)
        .json({ message: 'Table, dish and channel are required' });
    }

    if (!Object.values(ORDER_CHANNEL).includes(channel)) {
      return res.status(400).json({ message: 'Invalid channel' });
    }

    let resolvedItemName = itemName;
    let unitPrice;

    if (dishId) {
      const dish = await Dish.findOne({
        _id: dishId,
        restaurant: restaurantId,
        isActive: true,
      });
      if (!dish) {
        return res.status(404).json({ message: 'Dish not found' });
      }
      resolvedItemName = dish.name;
      unitPrice = dish.price;
    }

    const safeQuantity = Number.isFinite(Number(quantity))
      ? Math.max(1, Number(quantity))
      : 1;

    const totalPrice = unitPrice ? unitPrice * safeQuantity : undefined;

    const order = await Order.create({
      restaurant: restaurantId,
      tableNumber,
      guestName,
      dish: dishId || undefined,
      itemName: resolvedItemName,
      unitPrice,
      quantity: safeQuantity,
      totalPrice,
      channel,
      notes,
      createdBy: userId,
    });

    return res.status(201).json({
      id: order.id,
      tableNumber: order.tableNumber,
      guestName: order.guestName,
      itemName: order.itemName,
      quantity: order.quantity,
      unitPrice: order.unitPrice,
      totalPrice: order.totalPrice,
      status: order.status,
      channel: order.channel,
      orderedAt: order.orderedAt,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create order error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/orders/waiter/active
export async function listWaiterActiveOrders(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;

    const orders = await Order.find({
      restaurant: restaurantId,
      createdBy: userId,
      status: { $ne: ORDER_STATUS.SERVED },
    }).sort({ orderedAt: -1 });

    return res.json({ items: orders });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List waiter orders error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/orders/kitchen
export async function listKitchenQueue(req, res) {
  try {
    const { restaurantId } = req.user;

    const orders = await Order.find({
      restaurant: restaurantId,
      channel: ORDER_CHANNEL.KITCHEN,
      status: { $ne: ORDER_STATUS.SERVED },
    }).sort({ orderedAt: 1 });

    return res.json({ items: orders });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List kitchen queue error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/orders/bar
export async function listBarQueue(req, res) {
  try {
    const { restaurantId } = req.user;

    const orders = await Order.find({
      restaurant: restaurantId,
      channel: ORDER_CHANNEL.BAR,
      status: { $ne: ORDER_STATUS.SERVED },
    }).sort({ orderedAt: 1 });

    return res.json({ items: orders });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('List bar queue error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PATCH /api/orders/:id/status
export async function updateOrderStatus(req, res) {
  try {
    const { restaurantId, id: userId } = req.user;
    const { id } = req.params;
    const { status } = req.body || {};

    if (!Object.values(ORDER_STATUS).includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const order = await Order.findOne({
      _id: id,
      restaurant: restaurantId,
    });

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const now = new Date();

    if (status === ORDER_STATUS.IN_PROGRESS && !order.startedAt) {
      order.startedAt = now;
      order.acceptedBy = userId;
    }
    if (status === ORDER_STATUS.READY && !order.readyAt) {
      order.readyAt = now;
    }
    if (status === ORDER_STATUS.SERVED && !order.servedAt) {
      order.servedAt = now;
    }

    order.status = status;
    await order.save();

    return res.json({
      id: order.id,
      status: order.status,
      startedAt: order.startedAt,
      readyAt: order.readyAt,
      servedAt: order.servedAt,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update order status error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


