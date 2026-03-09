import mongoose from 'mongoose';
import { ENV } from './env.js';

export async function connectDB() {
  try {
    await mongoose.connect(ENV.MONGODB_URI);
    // eslint-disable-next-line no-console
    console.log('MongoDB connected');
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('MongoDB connection error', err);
    process.exit(1);
  }
}


