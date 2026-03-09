import { startOfDay, endOfDay, subDays } from 'date-fns';
import { Restaurant } from '../models/restaurant.model.js';
import { Order, ORDER_STATUS } from '../models/order.model.js';
import { Incident } from '../models/incident.model.js';
import { User } from '../models/user.model.js';

// GET /api/executive/overview
export async function networkOverview(_req, res) {
  try {
    const today = new Date();
    const startToday = startOfDay(today);
    const endToday = endOfDay(today);
    const sevenDaysAgo = subDays(startToday, 6);

    const restaurants = await Restaurant.find({
      industry: 'RESTAURANT',
      isActive: true,
    }).select('name code');

    if (restaurants.length === 0) {
      return res.json({
        network: {
          restaurantCount: 0,
          totalOrdersLast7: 0,
          totalIncidentsLast7: 0,
          complianceScore: 100,
        },
        restaurants: [],
      });
    }

    const restaurantIds = restaurants.map((r) => r._id);

    const [ordersAgg, incidentsAgg, staffAgg] = await Promise.all([
      Order.aggregate([
        {
          $match: {
            restaurant: { $in: restaurantIds },
            status: ORDER_STATUS.SERVED,
            orderedAt: { $gte: sevenDaysAgo, $lte: endToday },
          },
        },
        {
          $group: {
            _id: '$restaurant',
            count: { $sum: 1 },
          },
        },
      ]),
      Incident.aggregate([
        {
          $match: {
            restaurant: { $in: restaurantIds },
            createdAt: { $gte: sevenDaysAgo, $lte: endToday },
          },
        },
        {
          $group: {
            _id: '$restaurant',
            count: { $sum: 1 },
          },
        },
      ]),
      User.aggregate([
        {
          $match: {
            restaurant: { $in: restaurantIds },
            isActive: true,
          },
        },
        {
          $group: {
            _id: '$restaurant',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const ordersByRestaurant = new Map(
      ordersAgg.map((o) => [String(o._id), o.count]),
    );
    const incidentsByRestaurant = new Map(
      incidentsAgg.map((i) => [String(i._id), i.count]),
    );
    const staffByRestaurant = new Map(
      staffAgg.map((s) => [String(s._id), s.count]),
    );

    const restaurantSummaries = restaurants.map((r) => {
      const id = String(r._id);
      const ordersLast7 = ordersByRestaurant.get(id) || 0;
      const incidentsLast7 = incidentsByRestaurant.get(id) || 0;
      const activeStaff = staffByRestaurant.get(id) || 0;

      // Simple compliance score: start at 100 and subtract 5 per incident (floor at 0)
      const complianceScore = Math.max(0, 100 - incidentsLast7 * 5);

      return {
        id,
        name: r.name,
        code: r.code,
        ordersLast7,
        incidentsLast7,
        activeStaff,
        complianceScore,
      };
    });

    const totalOrdersLast7 = restaurantSummaries.reduce(
      (sum, r) => sum + r.ordersLast7,
      0,
    );
    const totalIncidentsLast7 = restaurantSummaries.reduce(
      (sum, r) => sum + r.incidentsLast7,
      0,
    );

    const networkCompliance =
      restaurantSummaries.length > 0
        ? Math.round(
            restaurantSummaries.reduce(
              (sum, r) => sum + r.complianceScore,
              0,
            ) / restaurantSummaries.length,
          )
        : 100;

    return res.json({
      network: {
        restaurantCount: restaurantSummaries.length,
        totalOrdersLast7,
        totalIncidentsLast7,
        complianceScore: networkCompliance,
        window: {
          from: sevenDaysAgo,
          to: endToday,
        },
      },
      restaurants: restaurantSummaries,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Network overview error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


