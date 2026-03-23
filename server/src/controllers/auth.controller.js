import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { Restaurant } from '../models/restaurant.model.js';
import { User, USER_ROLES } from '../models/user.model.js';
import { evaluateGeofenceMatch } from '../utils/geofence.js';

function createToken(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    restaurantId: user.restaurant.toString(),
  };

  return jwt.sign(payload, ENV.JWT_SECRET, {
    expiresIn: ENV.JWT_EXPIRES_IN,
  });
}

// POST /api/auth/bootstrap-restaurant
// One-time endpoint to create a restaurant + owner account
export async function bootstrapRestaurant(req, res) {
  try {
    const { restaurantName, restaurantCode, ownerName, ownerPin } = req.body || {};

    if (!restaurantName || !restaurantCode || !ownerName || !ownerPin) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const existingRestaurant = await Restaurant.findOne({
      code: restaurantCode.toUpperCase(),
    });
    if (existingRestaurant) {
      return res.status(409).json({ message: 'Restaurant code already exists' });
    }

    const restaurant = await Restaurant.create({
      name: restaurantName,
      code: restaurantCode,
    });

    const pinHash = await User.hashPin(ownerPin);
    const owner = await User.create({
      restaurant: restaurant.id,
      fullName: ownerName,
      pinHash,
      role: USER_ROLES.RESTAURANT_OWNER,
    });

    const token = createToken(owner);

    return res.status(201).json({
      token,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        code: restaurant.code,
      },
      user: {
        id: owner.id,
        fullName: owner.fullName,
        role: owner.role,
      },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Bootstrap error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/auth/login
export async function login(req, res) {
  try {
    const { restaurantCode, role, pin, latitude, longitude, accuracyMeters } = req.body || {};
    if (!restaurantCode || !role || !pin) {
      return res.status(400).json({ message: 'Missing credentials' });
    }

    const restaurant = await Restaurant.findOne({
      code: restaurantCode.toUpperCase(),
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const candidates = await User.find({
      restaurant: restaurant.id,
      role,
      isActive: true,
    });

    let user = null;
    // eslint-disable-next-line no-restricted-syntax
    for (const candidate of candidates) {
      // eslint-disable-next-line no-await-in-loop
      const isMatch = await candidate.comparePin(pin);
      if (isMatch) {
        user = candidate;
        break;
      }
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Enforce geofencing for staff on-site; executives and supervisors may log in from anywhere
    const isGeofenceExempt =
      user.role === USER_ROLES.EXECUTIVE || user.role === USER_ROLES.SUPERVISOR;
    const centerLat = Number(restaurant.geofenceCenter?.lat);
    const centerLng = Number(restaurant.geofenceCenter?.lng);
    const radiusM = Number(restaurant.geofenceRadiusMeters);
    const hasGeofence =
      restaurant.geofenceEnabled &&
      restaurant.geofenceCenter &&
      Number.isFinite(centerLat) &&
      Number.isFinite(centerLng) &&
      Number.isFinite(radiusM) &&
      radiusM > 0;

    if (!isGeofenceExempt && hasGeofence) {
      if (latitude == null || longitude == null) {
        return res.status(403).json({
          message:
            'Location required to login for this restaurant. Please allow location access and try again.',
        });
      }

      const geo = evaluateGeofenceMatch({
        userLat: latitude,
        userLng: longitude,
        centerLat,
        centerLng,
        radiusMeters: radiusM,
        accuracyMeters,
      });

      // eslint-disable-next-line no-console
      console.log('[auth/login geofence]', {
        restaurantCode: restaurant.code,
        userId: user.id,
        distanceMeters: Number.isFinite(geo.dist) ? Math.round(geo.dist * 10) / 10 : geo.dist,
        allowedMeters: Number.isFinite(geo.allowed) ? Math.round(geo.allowed * 10) / 10 : geo.allowed,
        configuredRadiusMeters: radiusM,
        slackMeters: geo.slackMeters,
        accuracyReportedMeters: accuracyMeters,
        accuracyBufferAppliedMeters: geo.accuracyBufferMeters,
        center: { lat: centerLat, lng: centerLng },
        user: { lat: geo.userLat, lng: geo.userLng },
        ok: geo.ok,
        reason: geo.reason,
      });

      if (!geo.ok) {
        const distanceM = Number.isFinite(geo.dist) ? Math.round(geo.dist) : null;

        let message =
          'You are outside the allowed radius for this restaurant. Please move closer to the restaurant and try again.';
        if (distanceM != null && distanceM > 500) {
          message =
            `Your device is about ${(distanceM / 1000).toFixed(1)} km from the map pin saved for this restaurant (allowed about ${Math.round(radiusM)} m). ` +
            'That usually means the saved location is wrong, not your GPS. Ask a manager: Management → Login location restriction → stand at the venue → “Use my current location” → Save.';
        }

        return res.status(403).json({
          message,
          code: 'GEOFENCE_OUTSIDE',
          geofenceHint: {
            distanceMeters: distanceM,
            allowedMeters: Number.isFinite(geo.allowed) ? Math.round(geo.allowed) : null,
            configuredRadiusMeters: radiusM,
            centerLat,
            centerLng,
          },
        });
      }
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = createToken(user);

    return res.json({
      token,
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        code: restaurant.code,
      },
      user: {
        id: user.id,
        fullName: user.fullName,
        role: user.role,
        branchName: user.branchName,
      },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Login error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// POST /api/auth/create-user
// Higher role creates accounts for staff
export async function createUser(req, res) {
  try {
    const { id: requesterId, role: requesterRole, restaurantId } = req.user;

    const { fullName, pin, role, branchName } = req.body || {};

    if (!fullName || !pin || !role) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // Only powerful roles can create others (owner, executive, managers, supervisors)
    const allowedCreators = new Set([
      USER_ROLES.EXECUTIVE,
      USER_ROLES.RESTAURANT_OWNER,
      USER_ROLES.RESTAURANT_MANAGER,
      USER_ROLES.SUPERVISOR,
    ]);

    if (!allowedCreators.has(requesterRole)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const pinHash = await User.hashPin(pin);

    const user = await User.create({
      restaurant: restaurantId,
      branchName,
      fullName,
      pinHash,
      role,
      createdBy: requesterId,
    });

    return res.status(201).json({
      id: user.id,
      fullName: user.fullName,
      role: user.role,
      branchName: user.branchName,
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Create user error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

// GET /api/auth/me
export async function me(req, res) {
  try {
    const { user: authUser } = req;

    const restaurant = await Restaurant.findById(authUser.restaurantId);
    const user = await User.findById(authUser.id);

    if (!restaurant || !user) {
      return res.status(404).json({ message: 'User or restaurant not found' });
    }

    return res.json({
      restaurant: {
        id: restaurant.id,
        name: restaurant.name,
        code: restaurant.code,
      },
      user: {
        id: user.id,
        fullName: user.fullName,
        role: user.role,
        branchName: user.branchName,
      },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Me error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}
