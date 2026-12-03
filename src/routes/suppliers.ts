import { Router, Request, Response } from 'express';
import { logger } from '../logger';
import { getSupplier, hotelsForCity } from '../suppliers/data';

export const suppliersRouter = Router();

/**
 * Dynamic mock supplier endpoint: GET /:supplier/hotels
 * instead of using the hardcoded supplierA and supplierB
 * If it is business logic to add more suppliers, we can add them here.
 */
suppliersRouter.get('/:supplier/hotels', (req: Request, res: Response) => {
  const id = req.params.supplier;
  const supplier = getSupplier(id);
  if (!supplier) {
    return res.status(404).json({ error: `Supplier ${id} not found` });
  }

  /** does the supplier have a down flag?
   * if it does, return a 503 error
   * if it doesn't, return the hotels for the city
   */
  const down = req.query.down === 'true';
  if (down) {
    logger.warn('supplier simulated down', { supplier: id });
    return res.status(503).json({ error: `${supplier.label} is unavailable` });
  }

  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const hotels = hotelsForCity(supplier.hotels, city);
  logger.info('supplier served', { supplier: id, city, count: hotels.length });
  return res.json(hotels);
});
