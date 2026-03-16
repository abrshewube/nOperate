import mongoose from 'mongoose';
import { USER_ROLES } from './user.model.js';

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    }, // e.g. BOLE-ATLAS
    industry: {
      type: String,
      enum: ['RESTAURANT'],
      default: 'RESTAURANT',
    },
    // Optional geofencing configuration for login
    geofenceEnabled: { type: Boolean, default: false },
    geofenceCenter: {
      lat: { type: Number },
      lng: { type: Number },
    },
    // Radius in meters within which non-system users can login
    geofenceRadiusMeters: { type: Number, default: 0 },
    branches: [
      {
        name: { type: String, required: true },
        location: String,
      },
    ],
    // Optional planned shift times per role (used for late/absence calculations)
    roleShiftSettings: [
      {
        role: { type: String, enum: Object.values(USER_ROLES), required: true },
        // Times stored as "HH:mm" in local restaurant time (e.g. "09:00")
        checkInTime: { type: String }, // planned start time
        checkOutTime: { type: String }, // planned end time
      },
    ],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Restaurant = mongoose.model('Restaurant', restaurantSchema);


