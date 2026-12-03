import { Router, Request, Response } from 'express';
import { logger } from '../logger';
import { runHotelAggregationWorkflow } from '../temporal/client';
import { getHotels, hasHotels } from '../redis/client';

export const hotelsRouter = Router();

function parseNumber(value: unknown): number | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

// GET /api/hotels[?city=&minPrice=&maxPrice=]
// city is optional (no city => all cities). cache-aside: only run the workflow
// when redis doesn't have this city yet, then always read back from redis.
hotelsRouter.get('/api/hotels', async (req: Request, res: Response) => {
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';

  const minPrice = parseNumber(req.query.minPrice);
  const maxPrice = parseNumber(req.query.maxPrice);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    return res.status(400).json({ error: 'minPrice cannot be greater than maxPrice' });
  }

  try {
    const cached = await hasHotels(city);
    if (!cached) await runHotelAggregationWorkflow(city);

    const hotels = await getHotels(city, minPrice, maxPrice);
    logger.info('returned hotels', { city: city || 'all', cached, minPrice, maxPrice, count: hotels.length });
    return res.json(hotels);
  } catch (err) {
    logger.error('failed to process /api/hotels', { city, error: (err as Error).message });
    return res.status(502).json({ error: 'Failed to aggregate hotels' });
  }
});
