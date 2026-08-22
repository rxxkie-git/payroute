import { prisma } from '../config/prisma';

export class WebhookService {
  async processWebhook(providerId: string, eventType: string, payload: any, paymentId: string) {
    // 1. Idempotency on webhook events
    const existing = await prisma.webhookEvent.findFirst({
      where: { providerId, paymentId, eventType }
    });

    if (existing && existing.processed) {
      return { success: true, message: 'Already processed' };
    }

    let webhookEvent = existing;
    if (!webhookEvent) {
      webhookEvent = await prisma.webhookEvent.create({
        data: {
          providerId,
          paymentId,
          eventType,
          payload: JSON.stringify(payload)
        }
      });
    }

    // 2. Process logic based on event type
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new Error('Payment not found');
    }

    if (eventType === 'payment.succeeded' && payment.status !== 'SUCCESS') {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'SUCCESS' }
      });
    } else if (eventType === 'payment.failed' && payment.status !== 'FAILED') {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'FAILED' }
      });
    } else if (eventType === 'payment.refunded') {
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: 'REFUNDED' }
      });
    }

    // 3. Mark processed
    await prisma.webhookEvent.update({
      where: { id: webhookEvent.id },
      data: { processed: true, processedAt: new Date() }
    });

    return { success: true };
  }
}
