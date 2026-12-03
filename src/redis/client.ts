import Redis from 'ioredis';
import { config } from '../config';
import { logger } from '../logger';
import { BestHotel } from '../types';

let client: Redis | null = null;

function getRedis(): Redis {
  if (!client) {
    client = new Redis(config.redisUrl, { maxRetriesPerRequest: 3, lazyConnect: false });
    client.on('error', (err) => logger.error('redis error', { err: err.message }));
    client.on('connect', () => logger.info('redis connected'));
  }
  return client;
}

function cityKey(city: string): string {
  // empty city means "all cities"
  return `hotels:${city.trim().toLowerCase() || 'all'}`;
}

// store the deduped hotels as a sorted set (score = price) so we can price-filter
// later with ZRANGEBYSCORE inside redis.
export async function saveHotels(city: string, hotels: BestHotel[]): Promise<void> {
  const redis = getRedis();
  const key = cityKey(city);

  const multi = redis.multi();
  multi.del(key);
  for (const hotel of hotels) {
    multi.zadd(key, hotel.price, JSON.stringify(hotel));
  }
  if (config.redisTtlSeconds > 0) {
    multi.expire(key, config.redisTtlSeconds);
  }
  await multi.exec();

  logger.info('saved hotels to redis', { city, key, count: hotels.length });
}

// read back, optionally filtered by price. the filtering is done by redis
// (ZRANGEBYSCORE), not in node. no min/max => -inf/+inf => everything.
export async function getHotels(city: string, minPrice?: number, maxPrice?: number): Promise<BestHotel[]> {
  const min = Number.isFinite(minPrice as number) ? (minPrice as number) : '-inf';
  const max = Number.isFinite(maxPrice as number) ? (maxPrice as number) : '+inf';
  const members = await getRedis().zrangebyscore(cityKey(city), min, max);
  return members.map((m) => JSON.parse(m) as BestHotel);
}

// is this city already cached (key exists / not expired)?
export async function hasHotels(city: string): Promise<boolean> {
  return (await getRedis().exists(cityKey(city))) === 1;
}

export async function pingRedis(): Promise<boolean> {
  try {
    return (await getRedis().ping()) === 'PONG';
  } catch {
    return false;
  }
}
