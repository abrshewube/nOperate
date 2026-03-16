import mongoose from 'mongoose';
import { TASK_CATEGORIES } from './task.model.js';

const taskTemplateSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    assignedToRole: {
      type: String,
      required: true,
      // Role that this template is assigned to (e.g., 'WAITER', 'CHEF', 'CLEANER')
    },
    title: { type: String, required: true },
    description: String,
    category: {
      type: String,
      enum: Object.values(TASK_CATEGORIES),
      required: true,
    },
    // If true, this checklist item is meant to be verified via QR scan on-site
    requiresQrScan: {
      type: Boolean,
      default: false,
    },
    // Optional time (HH:mm) by which the QR should be scanned (used for performance analysis)
    qrDueTime: {
      type: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true },
);

// Index for efficient queries
taskTemplateSchema.index({ restaurant: 1, category: 1, assignedToRole: 1, isActive: 1 });

export const TaskTemplate = mongoose.model('TaskTemplate', taskTemplateSchema);

