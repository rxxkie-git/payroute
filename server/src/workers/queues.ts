import { Queue } from 'bullmq';
import { redisClient } from '../services/idempotency.service'; // Reuse connection

export const paymentRetryQueue = new Queue('payment-retry', { connection: redisClient });
export const webhookQueue = new Queue('webhook', { connection: redisClient });
export const reconciliationQueue = new Queue('reconciliation', { connection: redisClient });
