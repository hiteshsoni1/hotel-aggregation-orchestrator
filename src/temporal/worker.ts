import { NativeConnection, Worker } from '@temporalio/worker';
import * as activities from './activities';
import { config } from '../config';
import { logger } from '../logger';

// hosts the workflow + activities and polls the task queue. retries the connect
// for a bit since temporal may still be starting (docker-compose).
async function run(): Promise<void> {
  let connection: NativeConnection | undefined;
  for (let attempt = 1; !connection; attempt++) {
    try {
      connection = await NativeConnection.connect({ address: config.temporalAddress });
    } catch (err) {
      if (attempt >= 15) throw err;
      logger.warn('worker: temporal not ready, retrying', { attempt, error: (err as Error).message });
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  const worker = await Worker.create({
    connection,
    namespace: config.temporalNamespace,
    taskQueue: config.taskQueue,
    workflowsPath: require.resolve('./workflows'),
    activities,
  });

  logger.info('temporal worker started', { taskQueue: config.taskQueue, address: config.temporalAddress });
  await worker.run();
}

run().catch((err) => {
  logger.error('worker crashed', { error: (err as Error).message });
  process.exit(1);
});
