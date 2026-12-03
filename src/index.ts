import express from 'express';
import { config } from './config';
import { logger } from './logger';
import { suppliersRouter } from './routes/suppliers';
import { hotelsRouter } from './routes/hotels';
import { healthRouter } from './routes/health';
import { listSuppliers } from './suppliers/data';

const app = express();
app.use(express.json());

app.use((req, _res, next) => {
  logger.info('http request', { method: req.method, url: req.originalUrl });
  next();
});

app.use(hotelsRouter);
app.use(healthRouter);
// suppliers router last - its /:supplier/hotels is greedy and would otherwise
// swallow /api/hotels.
app.use(suppliersRouter);

app.get('/', (_req, res) => {
  res.json({
    service: 'hotel-aggregation-orchestrator',
    endpoints: [
      'GET /api/hotels?city=delhi',
      'GET /api/hotels?city=delhi&minPrice=5000&maxPrice=7000',
      ...listSuppliers().map((s) => `GET /${s.id}/hotels?city=delhi`),
      'GET /health',
    ],
  });
});

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(config.port, () => {
  logger.info('hotel-aggregation-orchestrator API listening', { port: config.port });
});
