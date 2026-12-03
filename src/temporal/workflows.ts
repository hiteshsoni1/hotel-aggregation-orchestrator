import { proxyActivities, log } from '@temporalio/workflow';
import type * as activities from './activities';
import type { BestHotel, SupplierInfo } from '../types';
import { mergeCheapest } from '../lib/merge';

const { fetchSupplierHotels, saveHotelsToRedis } = proxyActivities<typeof activities>({
  startToCloseTimeout: '10 seconds',
  retry: { maximumAttempts: 2, initialInterval: '500ms', backoffCoefficient: 2 },
});

// fan out to every supplier in parallel, merge + dedupe (cheapest per name),
// save to redis and return the list. a supplier that fails is just skipped.
export async function hotelAggregationWorkflow(city: string, suppliers: SupplierInfo[]): Promise<BestHotel[]> {
  log.info('workflow started', { city, suppliers: suppliers.map((s) => s.id) });

  const results = await Promise.allSettled(suppliers.map((s) => fetchSupplierHotels(s.id, city)));

  const groups = results.map((result, i) => {
    if (result.status === 'fulfilled') {
      return { supplier: suppliers[i].label, hotels: result.value };
    }
    log.warn('supplier failed, continuing without it', { supplier: suppliers[i].id, reason: String(result.reason) });
    return { supplier: suppliers[i].label, hotels: [] };
  });

  const deduped = mergeCheapest(groups);
  log.info('merged hotels', { suppliersQueried: suppliers.length, deduped: deduped.length });

  await saveHotelsToRedis(city, deduped);
  return deduped;
}
