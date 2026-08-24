import { Request, Response, NextFunction } from 'express';
import { WebhookService } from '../services/webhook.service';

export class WebhookController {
  private webhookService: WebhookService;

  constructor() {
    this.webhookService = new WebhookService();
  }

  handleProviderWebhook = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const providerId = req.params.provider as string;
      const payload = req.body;
      const signature = req.headers['x-provider-signature'] as string;
      
      const eventType = payload.eventType;
      const paymentId = payload.paymentId;
      
      if (!eventType || !paymentId) {
        return res.status(400).json({ error: 'Missing eventType or paymentId' });
      }

      const { prisma } = await import('../config/prisma');
      const payment = await prisma.payment.findUnique({
        where: { id: paymentId },
        include: { merchant: true }
      });

      if (!payment) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      if (signature && payment.merchant.webhookSecret) {
        const isValid = this.webhookService.verifySignature(JSON.stringify(payload), signature, payment.merchant.webhookSecret);
        if (!isValid) {
          return res.status(401).json({ error: 'Invalid signature' });
        }
      }

      await this.webhookService.receiveWebhook(providerId, eventType, payload, paymentId);
      
      res.status(200).json({ received: true });
    } catch (error) {
      next(error);
    }
  };
}
