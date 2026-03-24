import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_ROLES = {
  EXECUTIVE: 'EXECUTIVE',
  RESTAURANT_OWNER: 'RESTAURANT_OWNER',
  RESTAURANT_MANAGER: 'RESTAURANT_MANAGER',
  SUPERVISOR: 'SUPERVISOR',
  KITCHEN_MANAGER: 'KITCHEN_MANAGER',
  INVENTORY_MANAGER: 'INVENTORY_MANAGER',
  WAITER: 'WAITER',
  BARISTA: 'BARISTA',
  CHEF: 'CHEF',
  CLEANER: 'CLEANER',
};

const userSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    branchName: { type: String },
    fullName: { type: String, required: true },
    // Hashed numeric PIN used for authentication instead of username/password
    pinHash: { type: String, required: true },
    role: {
      type: String,
      enum: Object.values(USER_ROLES),
      required: true,
    },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
    // Optional per-employee planned times (Western HH:mm). Empty = use restaurant role default.
    shiftTimeOverride: {
      checkInTime: { type: String, default: '' },
      checkOutTime: { type: String, default: '' },
    },
  },
  { timestamps: true },
);

userSchema.methods.comparePin = function comparePin(plainPin) {
  // Gracefully handle legacy users that may not yet have a pinHash
  if (!this.pinHash) return false;
  return bcrypt.compare(plainPin, this.pinHash);
};

userSchema.statics.hashPin = async function hashPin(plainPin) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plainPin, salt);
};

export const User = mongoose.model('User', userSchema);


