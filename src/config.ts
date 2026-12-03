// config from env. defaults are for local dev; docker-compose sets its own.
export const config = {
  port: parseInt(process.env.PORT ?? '3000', 10),

  temporalAddress: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233',
  temporalNamespace: process.env.TEMPORAL_NAMESPACE ?? 'default',
  taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? 'hotel-aggregation',

  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  redisTtlSeconds: parseInt(process.env.REDIS_TTL_SECONDS ?? '3600', 10),

  // base url the worker uses to reach the mock supplier endpoints
  // (in docker-compose this is the app service, e.g. http://app:3000)
  supplierBaseUrl: process.env.SUPPLIER_BASE_URL ?? 'http://localhost:3000',
};
