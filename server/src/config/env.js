import dotenv from 'dotenv';

dotenv.config();

const num = (v, fallback) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
};

export const ENV = {
  PORT: process.env.PORT || 4000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/noperate_restaurant',
  JWT_SECRET: process.env.JWT_SECRET || 'change-me-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  /** Extra meters beyond configured radius + GPS accuracy (typical GPS error ~10–40m). */
  GEOFENCE_SLACK_METERS: num(process.env.GEOFENCE_SLACK_METERS, 50),
  /** Cap on how much device-reported accuracy widens the allowed circle (meters). */
  GEOFENCE_MAX_ACCURACY_BUFFER_METERS: num(process.env.GEOFENCE_MAX_ACCURACY_BUFFER_METERS, 150),
};


