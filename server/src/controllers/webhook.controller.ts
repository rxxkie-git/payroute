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
      
      // basic validation (in reality we would verify signature)
      const eventType = payload.eventType;
      const paymentId = payload.paymentId; // Assuming mock provider sends this
      
      if (!eventType || !paymentId) {
        return res.status(400).json({ error: 'Missing eventType or paymentId' });
      }

      await this.webhookService.processWebhook(providerId, eventType, payload, paymentId);
      
      res.status(200).json({ received: true });
    } catch (error) {
      next(error);
    }
  };
}
