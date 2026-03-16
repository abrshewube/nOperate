import mongoose from 'mongoose';

export const TASK_CATEGORIES = {
  OPENING: 'OPENING',
  MIDDAY: 'MIDDAY',
  CLOSING: 'CLOSING',
  HANDOVER: 'HANDOVER',
};

export const TASK_STATUS = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
};

const taskSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: { type: String, required: true },
    description: String,
    category: {
      type: String,
      enum: Object.values(TASK_CATEGORIES),
      required: true,
    },
    // If true, this task is expected to be completed/verified via QR scan
    requiresQrScan: {
      type: Boolean,
      default: false,
    },
    // Optional time (HH:mm) by which QR should be scanned for this task
    qrDueTime: {
      type: String,
    },
    status: {
      type: String,
      enum: Object.values(TASK_STATUS),
      default: TASK_STATUS.PENDING,
    },
    scheduledFor: { type: Date, required: true }, // date-only semantics
    completedAt: Date,
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true },
);

export const Task = mongoose.model('Task', taskSchema);


