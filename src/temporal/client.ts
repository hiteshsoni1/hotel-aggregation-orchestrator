import { Connection, Client } from '@temporalio/client';
import { randomUUID } from 'crypto';
import { config } from '../config';
import { logger } from '../logger';
import { hotelAggregationWorkflow } from './workflows';
import { listSuppliers } from '../suppliers/data';
import { BestHotel } from '../types';

let clientPromise: Promise<Client> | null = null;

// shared client. only cache a successful connection so a failed connect
// doesn't get stuck and retries on the next request.
export function getTemporalClient(): Promise<Client> {
  if (!clientPromise) {
    clientPromise = Connection.connect({ address: config.temporalAddress })
      .then((connection) => {
        logger.info('connected to temporal', { address: config.temporalAddress });
        return new Client({ connection, namespace: config.temporalNamespace });
      })
      .catch((err) => {
        clientPromise = null;
        throw err;
      });
  }
  return clientPromise;
}

export async function runHotelAggregationWorkflow(city: string): Promise<BestHotel[]> {
  const client = await getTemporalClient();
  const handle = await client.workflow.start(hotelAggregationWorkflow, {
    args: [city, listSuppliers()],
    taskQueue: config.taskQueue,
    workflowId: `hotel-aggregation:${city.toLowerCase() || 'all'}:${randomUUID()}`,
  });
  logger.info('started workflow', { workflowId: handle.workflowId, city });
  return handle.result();
}
