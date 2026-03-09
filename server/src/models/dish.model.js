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
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export const Dish = mongoose.model('Dish', dishSchema);


