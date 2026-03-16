import { Restaurant } from '../models/restaurant.model.js';
import { USER_ROLES } from '../models/user.model.js';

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

// GET /api/restaurants/me/geofence
// Fetch current geofencing settings for the authenticated restaurant
export async function getGeofenceSettings(req, res) {
  try {
    const { restaurantId } = req.user;
    const restaurant = await Restaurant.findById(restaurantId).select(
      'geofenceEnabled geofenceCenter geofenceRadiusMeters name code',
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
      geofence: {
        enabled: restaurant.geofenceEnabled,
        center: restaurant.geofenceCenter,
        radiusMeters: restaurant.geofenceRadiusMeters,
      },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Get geofence settings error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PUT /api/restaurants/me/geofence
// Update geofencing settings (owner/manager/executive only, enforced by route middleware)
export async function updateGeofenceSettings(req, res) {
  try {
    const { restaurantId } = req.user;
    const { enabled, lat, lng, radiusMeters } = req.body || {};

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    if (typeof enabled === 'boolean') {
      restaurant.geofenceEnabled = enabled;
    }

    if (lat != null && lng != null) {
      restaurant.geofenceCenter = {
        lat: Number(lat),
        lng: Number(lng),
      };
    }

    if (radiusMeters != null) {
      const radius = Number(radiusMeters);
      if (Number.isNaN(radius) || radius < 0) {
        return res.status(400).json({ message: 'Radius must be a non-negative number' });
      }
      restaurant.geofenceRadiusMeters = radius;
    }

    await restaurant.save();

    return res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        code: restaurant.code,
      },
      geofence: {
        enabled: restaurant.geofenceEnabled,
        center: restaurant.geofenceCenter,
        radiusMeters: restaurant.geofenceRadiusMeters,
      },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update geofence settings error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/restaurants/me/shift-settings
// Returns planned check-in and check-out times per role for this restaurant
export async function getShiftSettings(req, res) {
  try {
    const { restaurantId } = req.user;

    const restaurant = await Restaurant.findById(restaurantId).select(
      'name code roleShiftSettings',
    );

    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    // Ensure all roles are represented, even if not yet configured
    const existingByRole = new Map(
      (restaurant.roleShiftSettings || []).map((s) => [s.role, s]),
    );

    const allRoles = Object.values(USER_ROLES);
    const settings = allRoles.map((role) => {
      const existing = existingByRole.get(role);
      return {
        role,
        checkInTime: existing?.checkInTime || '',
        checkOutTime: existing?.checkOutTime || '',
      };
    });

    return res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        code: restaurant.code,
      },
      shiftSettings: settings,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Get shift settings error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// PUT /api/restaurants/me/shift-settings
// Updates planned check-in and check-out times per role
export async function updateShiftSettings(req, res) {
  try {
    const { restaurantId } = req.user;
    const { shiftSettings } = req.body || {};

    if (!Array.isArray(shiftSettings)) {
      return res.status(400).json({ message: 'shiftSettings must be an array' });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const allowedRoles = new Set(Object.values(USER_ROLES));

    const cleaned = shiftSettings
      .filter((s) => allowedRoles.has(s.role))
      .map((s) => ({
        role: s.role,
        checkInTime: typeof s.checkInTime === 'string' ? s.checkInTime : '',
        checkOutTime: typeof s.checkOutTime === 'string' ? s.checkOutTime : '',
      }));

    restaurant.roleShiftSettings = cleaned;
    await restaurant.save();

    return res.json({ message: 'Shift settings updated', shiftSettings: cleaned });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Update shift settings error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}


