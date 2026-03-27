import dotenv from 'dotenv';

dotenv.config();

const num = (v, fallback) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
};

export const ENV = {
  PORT: process.env.PORT || 4000,
  CORS_ORIGINS:
    process.env.CORS_ORIGINS || 'http://localhost:5173,https://n-operate.vercel.app',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb+srv://ourmella:ourmella@cluster0.mhcv10g.mongodb.net/nOperate?appName=Cluster0',
  JWT_SECRET: process.env.JWT_SECRET || 'change-me-inlllllh76jhfghghg54c88hffgggg-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  /** Extra meters beyond configured radius + GPS accuracy (typical GPS error ~10–40m). */
  GEOFENCE_SLACK_METERS: num(process.env.GEOFENCE_SLACK_METERS, 50),
  /** Cap on how much device-reported accuracy widens the allowed circle (meters). */
  GEOFENCE_MAX_ACCURACY_BUFFER_METERS: num(process.env.GEOFENCE_MAX_ACCURACY_BUFFER_METERS, 150),
  /**
   * DigitalOcean Spaces (S3-compatible). Prefer env in production; fallbacks for local dev only.
   * Rotate keys if they were ever exposed.
   */
  SPACES_ENDPOINT: process.env.SPACES_ENDPOINT || 'https://fra1.digitaloceanspaces.com',
  SPACES_REGION: process.env.SPACES_REGION || 'fra1',
  SPACES_KEY: process.env.SPACES_KEY || 'DO00ZK6FZAZRC4Y6MFP4',
  SPACES_SECRET:
    process.env.SPACES_SECRET || 'hvJt+JJamv5WZbj/rVNbhQ7xToo6Zs1CjJeoA/ddfjQ',
  SPACES_BUCKET: process.env.SPACES_BUCKET || 'ourmela',
  SPACES_PUBLIC_BASE_URL:
    process.env.SPACES_PUBLIC_BASE_URL || 'https://ourmela.fra1.digitaloceanspaces.com',
};


