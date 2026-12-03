import { Router, Request, Response } from 'express';
import axios from 'axios';
import { config } from '../config';
import { pingRedis } from '../redis/client';
import { listSuppliers } from '../suppliers/data';
import { SupplierInfo } from '../types';

export const healthRouter = Router();

async function checkSupplier(supplier: SupplierInfo) {
  const url = `${config.supplierBaseUrl}/${supplier.id}/hotels`;
  try {
    const res = await axios.get(url, { timeout: 3000, validateStatus: () => true });
    return { supplier: supplier.label, healthy: res.status === 200, detail: `HTTP ${res.status}` };
  } catch (err) {
    return { supplier: supplier.label, healthy: false, detail: (err as Error).message };
  }
}

// reports each supplier + redis. 200 only if everything is healthy, else 503.
healthRouter.get('/health', async (_req: Request, res: Response) => {
  const [suppliers, redisOk] = await Promise.all([
    Promise.all(listSuppliers().map(checkSupplier)),
    pingRedis(),
  ]);

  const allHealthy = suppliers.every((s) => s.healthy) && redisOk;
  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'ok' : 'degraded',
    suppliers,
    redis: { healthy: redisOk },
  });
});
