import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { Restaurant } from '../models/restaurant.model.js';
import { User, USER_ROLES } from '../models/user.model.js';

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
    const { restaurantName, restaurantCode, ownerName, ownerUsername, password } =
      req.body || {};

    if (!restaurantName || !restaurantCode || !ownerName || !ownerUsername || !password) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const existingRestaurant = await Restaurant.findOne({
      code: restaurantCode.toUpperCase(),
    });
    if (existingRestaurant) {
      return res.status(409).json({ message: 'Restaurant code already exists' });
    }

    const existingUser = await User.findOne({
      username: ownerUsername.toLowerCase(),
    });
    if (existingUser) {
      return res.status(409).json({ message: 'Username already taken' });
    }

    const restaurant = await Restaurant.create({
      name: restaurantName,
      code: restaurantCode,
    });

    const passwordHash = await User.hashPassword(password);
    const owner = await User.create({
      restaurant: restaurant.id,
      fullName: ownerName,
      username: ownerUsername.toLowerCase(),
      passwordHash,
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
        username: owner.username,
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
    const { restaurantCode, username, password } = req.body || {};
    if (!restaurantCode || !username || !password) {
      return res.status(400).json({ message: 'Missing credentials' });
    }

    const restaurant = await Restaurant.findOne({
      code: restaurantCode.toUpperCase(),
    });
    if (!restaurant) {
      return res.status(404).json({ message: 'Restaurant not found' });
    }

    const user = await User.findOne({
      restaurant: restaurant.id,
      username: username.toLowerCase(),
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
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
        username: user.username,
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

    const { fullName, username, password, role, branchName } = req.body || {};

    if (!fullName || !username || !password || !role) {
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

    const usernameTaken = await User.findOne({
      username: username.toLowerCase(),
    });
    if (usernameTaken) {
      return res.status(409).json({ message: 'Username already taken' });
    }

    const passwordHash = await User.hashPassword(password);

    const user = await User.create({
      restaurant: restaurantId,
      branchName,
      fullName,
      username: username.toLowerCase(),
      passwordHash,
      role,
      createdBy: requesterId,
    });

    return res.status(201).json({
      id: user.id,
      fullName: user.fullName,
      username: user.username,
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
        username: user.username,
        branchName: user.branchName,
      },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Me error', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
}
