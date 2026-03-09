import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: { type: String, required: true }, // e.g. Safety, Equipment, Customer, Supply
    description: { type: String, required: true },
    photoUrl: String,
    anonymous: { type: Boolean, default: false },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'low',
    },
  },
  { timestamps: true },
);

export const Incident = mongoose.model('Incident', incidentSchema);


