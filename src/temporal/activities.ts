import axios from 'axios';
import { config } from '../config';
import { logger } from '../logger';
import { Hotel, BestHotel } from '../types';
import { saveHotels } from '../redis/client';

// fetch one supplier's hotels over HTTP. errors just propagate - temporal retries,
// and the workflow carries on with whatever the other suppliers returned.
export async function fetchSupplierHotels(supplierId: string, city: string): Promise<Hotel[]> {
  const url = `${config.supplierBaseUrl}/${supplierId}/hotels`;
  logger.info('activity: fetching supplier hotels', { supplier: supplierId, city, url });

  const res = await axios.get<Hotel[]>(url, { params: { city }, timeout: 5000 });
  logger.info('activity: supplier responded', { supplier: supplierId, count: res.data.length });
  return res.data;
}

export async function saveHotelsToRedis(city: string, hotels: BestHotel[]): Promise<void> {
  await saveHotels(city, hotels);
}
