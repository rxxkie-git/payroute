import { prisma } from '../config/prisma';
import crypto from 'crypto';
import { PaymentStatus, WebhookEvent } from '@prisma/client';
import { PaymentStateService } from './paymentState.service';
import { webhookQueue } from '../workers/queues';
import { BadRequestError, UnauthorizedError } from '../utils/errors';

export class WebhookService {
  verifySignature(payload: string, signature: string, secret: string): boolean {
    const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return expected === signature;
  }

  async receiveWebhook(providerId: string, eventType: string, payload: any, paymentId: string) {
    const existing = await prisma.webhookEvent.findFirst({
      where: { providerId, paymentId, eventType }
    });

    if (existing) {
      if (existing.processed) return { success: true, message: 'Already processed' };
      // Enqueue again if not processed
      await webhookQueue.add('process-webhook', { eventId: existing.id });
      return { success: true, message: 'Re-queued for processing' };
    }

    const webhookEvent = await prisma.webhookEvent.create({
      data: {
        providerId,
        paymentId,
        eventType,
        payload
      }
    });

    // Enqueue job for async processing
    await webhookQueue.add('process-webhook', { eventId: webhookEvent.id }, { attempts: 5, backoff: { type: 'exponential', delay: 1000 } });
    return { success: true, message: 'Queued for processing' };
  }

  async processEvent(event: WebhookEvent) {
    const payment = await prisma.payment.findUnique({ where: { id: event.paymentId } });
    if (!payment) throw new Error(`Payment ${event.paymentId} not found`);

    let newStatus: PaymentStatus | null = null;
    
    if (event.eventType === 'payment.succeeded') newStatus = PaymentStatus.SUCCESS;
    else if (event.eventType === 'payment.failed') newStatus = PaymentStatus.FAILED;
    else if (event.eventType === 'payment.refunded') newStatus = PaymentStatus.REFUNDED;

    if (newStatus && PaymentStateService.canTransition(payment.status, newStatus)) {
      await PaymentStateService.transitionState(payment.id, newStatus);
      
      await prisma.auditLog.create({
        data: {
          merchantId: payment.merchantId,
          action: 'WEBHOOK_UPDATE',
          entityType: 'PAYMENT',
          entityId: payment.id,
          metadata: { previousStatus: payment.status, newStatus, eventId: event.id }
        }
      });
    }
  }
}
