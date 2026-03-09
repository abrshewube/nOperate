import jwt from 'jsonwebtoken';
import { ENV } from '../config/env.js';
import { User } from '../models/user.model.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const payload = jwt.verify(token, ENV.JWT_SECRET);
    const user = await User.findById(payload.sub).populate('restaurant');

    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User not found or inactive' });
    }

    req.user = {
      id: user.id,
      role: user.role,
      restaurantId: user.restaurant.id,
      branchName: user.branchName,
    };

    next();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('Auth error', err);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    next();
  };
}


