import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    shiftDate: { type: Date, required: true },
    checkInAt: Date,
    checkOutAt: Date,
    wasLate: { type: Boolean, default: false },
    lateMinutes: { type: Number, default: 0 },
  },
  { timestamps: true },
);

attendanceSchema.index({ restaurant: 1, user: 1, shiftDate: 1 }, { unique: true });

export const Attendance = mongoose.model('Attendance', attendanceSchema);


