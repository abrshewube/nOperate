import mongoose from 'mongoose';

const inventoryItemSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    // Free-text unit (e.g. 'kg', 'litre', 'bottle', 'pack')
    unit: {
      type: String,
      default: 'unit',
      trim: true,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    notes: {
      type: String,
      trim: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

inventoryItemSchema.index({ restaurant: 1, name: 1 }, { unique: true });

export const InventoryItem = mongoose.model('InventoryItem', inventoryItemSchema);



