export * from './queues';
export * from './paymentRetry.worker';
export * from './reconciliation.worker';
export * from './webhook.worker';

// Start a recurring job for reconciliation
import { reconciliationQueue } from './queues';

export async function setupRecurringJobs() {
  // Use a simple cron or interval if BullMQ repeat is complex, or add it once and let the worker re-add it.
  await reconciliationQueue.add(
    'reconciliation-job', 
    {}, 
    { delay: 60000 }
  );
  console.log('[Workers] Recurring jobs setup complete.');
}
