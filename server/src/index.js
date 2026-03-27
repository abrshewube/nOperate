import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import { ENV } from './config/env.js';
import authRoutes from './routes/auth.routes.js';
import staffRoutes from './routes/staff.routes.js';
import restaurantRoutes from './routes/restaurant.routes.js';
import taskRoutes from './routes/task.routes.js';
import attendanceRoutes from './routes/attendance.routes.js';
import incidentRoutes from './routes/incident.routes.js';
import orderRoutes from './routes/order.routes.js';
import metricsRoutes from './routes/metrics.routes.js';
import executiveRoutes from './routes/executive.routes.js';
import dishRoutes from './routes/dish.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import unitRoutes from './routes/unit.routes.js';
import taskTemplateRoutes from './routes/taskTemplate.routes.js';
import trainingRoutes from './routes/training.routes.js';

async function bootstrap() {
  await connectDB();

  const app = express();
  const allowedOrigins = [
    'http://localhost:5173',
    'https://n-operate.vercel.app',
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow non-browser/server-to-server requests without Origin header.
        if (!origin) return callback(null, true);
        if (allowedOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'nOperate-restaurant-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/restaurants', restaurantRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/task-templates', taskTemplateRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/metrics', metricsRoutes);
  app.use('/api/executive', executiveRoutes);
  app.use('/api/dishes', dishRoutes);
  app.use('/api/inventory-items', inventoryRoutes);
  app.use('/api/units', unitRoutes);
  app.use('/api/training', trainingRoutes);

  app.listen(ENV.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`API listening on http://localhost:${ENV.PORT}`);
  });
}

bootstrap().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start API', err);
  process.exit(1);
});


