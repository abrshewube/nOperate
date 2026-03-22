import mongoose from 'mongoose';

const unitSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    name: { type: String, required: true, trim: true },
    symbol: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

unitSchema.index({ restaurant: 1, name: 1 }, { unique: true });

export const Unit = mongoose.model('Unit', unitSchema);
