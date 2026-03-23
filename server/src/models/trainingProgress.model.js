import mongoose from 'mongoose';

const trainingProgressSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainingCourse',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    completedLessons: [{ type: mongoose.Schema.Types.ObjectId }],
  },
  { timestamps: true },
);

trainingProgressSchema.index({ course: 1, user: 1 }, { unique: true });

export const TrainingProgress = mongoose.model('TrainingProgress', trainingProgressSchema);
