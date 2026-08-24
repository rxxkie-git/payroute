import { Worker, Job } from 'bullmq';
import { redisClient } from '../services/idempotency.service';
import { PaymentOrchestrator } from '../orchestrator/PaymentOrchestrator';

export const paymentRetryWorker = new Worker(
  'payment-retry',
  async (job: Job) => {
    const { merchantId, payload, idempotencyKey } = job.data;
    const orchestrator = new PaymentOrchestrator();
    
    // Process payment again (we will need a special flag to bypass idempotency check if we want,
    // or since idempotency key is the same, and it's FAILED, we might need to clear the idempotency record?
    // Wait, if it failed temporarily, the idempotency record might contain 400. 
    // Usually, idempotency records are only saved for terminal states. 
    // If it's a retry, we shouldn't have saved a terminal SUCCESS record. 
    // Let's call a specific retry method or just processPayment.
    // To make it simple, we'll just clear the idempotency lock and record if we are retrying.
    const { IdempotencyService } = await import('../services/idempotency.service');
    const idempService = new IdempotencyService();
    
    const existing = await idempService.getExistingRecord(merchantId, idempotencyKey);
    if (existing && existing.responseCode !== 200) {
      // If it failed before, delete it so we can retry
      const { prisma } = await import('../config/prisma');
      await prisma.idempotencyRecord.delete({
        where: { id: existing.id }
      });
    }

    console.log(`[PaymentRetryWorker] Retrying payment for idempotencyKey: ${idempotencyKey}`);
    await orchestrator.processPayment(merchantId, payload, idempotencyKey);
  },
  { connection: redisClient }
);
