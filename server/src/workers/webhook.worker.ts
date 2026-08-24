import { Worker, Job } from 'bullmq';
import { redisClient } from '../services/idempotency.service';
import { WebhookService } from '../services/webhook.service';
import { prisma } from '../config/prisma';

export const webhookWorker = new Worker(
  'webhook',
  async (job: Job) => {
    const { eventId } = job.data;
    
    const event = await prisma.webhookEvent.findUnique({ where: { id: eventId } });
    if (!event || event.processed) {
      return;
    }

    console.log(`[WebhookWorker] Processing event ${eventId}`);
    
    const webhookService = new WebhookService();
    try {
      await webhookService.processEvent(event);
      
      await prisma.webhookEvent.update({
        where: { id: eventId },
        data: { processed: true, processedAt: new Date() }
      });
    } catch (error) {
      console.error(`[WebhookWorker] Failed to process event ${eventId}:`, error);
      throw error; // Let BullMQ handle retry
    }
  },
  { connection: redisClient }
);
