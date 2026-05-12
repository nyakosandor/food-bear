import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';

import { AppDataSource } from './data-source';
import { authMiddleware } from './middleware/auth';
import authRoutes from './routes/auth.routes';
import partnersRoutes from './routes/partners.routes';
import foodsRoutes from './routes/foods.routes';
import couriersRoutes from './routes/couriers.routes';
import ordersRoutes from './routes/orders.routes';

dotenv.config();

async function bootstrap() {
  await AppDataSource.initialize();
  console.log('Database initialized.');

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));
  app.use(authMiddleware);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/partners', partnersRoutes);
  app.use('/api/foods', foodsRoutes);
  app.use('/api/couriers', couriersRoutes);
  app.use('/api/orders', ordersRoutes);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, () => {
    console.log(`FoodBear API listening on http://localhost:${port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
