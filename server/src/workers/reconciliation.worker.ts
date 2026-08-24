import { Worker, Job } from 'bullmq';
import { redisClient } from '../services/idempotency.service';
import { prisma } from '../config/prisma';
import { PaymentStatus, AttemptStatus } from '@prisma/client';
import { providerRegistry } from '../providers/MockProviders';
import { PaymentStateService } from '../services/paymentState.service';

export const reconciliationWorker = new Worker(
  'reconciliation',
  async (job: Job) => {
    console.log('[ReconciliationWorker] Starting reconciliation job...');
    // Find uncertain payments
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    
    const uncertainPayments = await prisma.payment.findMany({
      where: {
        status: PaymentStatus.PROCESSING,
        createdAt: {
          lt: fiveMinutesAgo
        },
        providerId: {
          not: null
        }
      }
    });

    for (const payment of uncertainPayments) {
      if (!payment.providerId) continue;
      
      const provider = providerRegistry.getProvider(payment.providerId);
      try {
        const statusResponse = await provider.getPaymentStatus(payment.providerTransactionId || payment.id);
        
        let newStatus: PaymentStatus | null = null;
        if (statusResponse.status === 'SUCCESS') newStatus = PaymentStatus.SUCCESS;
        else if (statusResponse.status === 'FAILED') newStatus = PaymentStatus.FAILED;
        else if (statusResponse.status === 'DECLINED') newStatus = PaymentStatus.DECLINED;

        if (newStatus && PaymentStateService.canTransition(payment.status, newStatus)) {
          await PaymentStateService.transitionState(payment.id, newStatus);
          
          await prisma.payment.update({
            where: { id: payment.id },
            data: {
              providerTransactionId: statusResponse.providerTransactionId,
              failureReason: statusResponse.responseMessage
            }
          });

          // Create audit log
          await prisma.auditLog.create({
            data: {
              merchantId: payment.merchantId,
              action: 'RECONCILIATION_CORRECTION',
              entityType: 'PAYMENT',
              entityId: payment.id,
              metadata: { previousStatus: payment.status, newStatus }
            }
          });
        }
      } catch (error) {
        console.error(`[ReconciliationWorker] Failed to reconcile payment ${payment.id}:`, error);
      }
    }
    
    // Schedule next run in 1 minute
    const { reconciliationQueue } = await import('./queues');
    await reconciliationQueue.add('reconciliation-job', {}, { delay: 60000 });
  },
  { connection: redisClient }
);
