import mongoose from 'mongoose';
import { USER_ROLES } from './user.model.js';

const blockSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['TEXT', 'PDF', 'YOUTUBE', 'IMAGE'],
      required: true,
    },
    order: { type: Number, default: 0 },
    title: { type: String, trim: true, default: '' },
    textHtml: { type: String, default: '' },
    resourceUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    youtubeUrl: { type: String, default: '' },
  },
  { _id: true },
);

const lessonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    blocks: [blockSchema],
  },
  { _id: true },
);

const chapterSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    order: { type: Number, default: 0 },
    lessons: [lessonSchema],
  },
  { _id: true },
);

const trainingCourseSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    targetRoles: [{ type: String, enum: Object.values(USER_ROLES) }],
    published: { type: Boolean, default: false },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    chapters: [chapterSchema],
  },
  { timestamps: true },
);

export const TrainingCourse = mongoose.model('TrainingCourse', trainingCourseSchema);
