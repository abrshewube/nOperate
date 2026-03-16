import mongoose from 'mongoose';

const dishSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    name: { type: String, required: true },
    channel: {
      type: String,
      enum: ['KITCHEN', 'BAR'],
      default: 'KITCHEN',
    },
    price: { type: Number, required: true },
    // Simple inventory tracking for this item
    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Free-text unit (e.g. 'kg', 'litre', 'bottle', 'plate')
    unit: {
      type: String,
      default: 'unit',
      trim: true,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Dish = mongoose.model('Dish', dishSchema);


