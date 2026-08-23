import { Request, Response, NextFunction } from 'express';
import { PaymentOrchestrator } from '../orchestrator/PaymentOrchestrator';
import { BadRequestError } from '../utils/errors';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

export class PaymentController {
  private orchestrator: PaymentOrchestrator;

  constructor() {
    this.orchestrator = new PaymentOrchestrator();
  }

  createPayment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;
      if (!merchantId) throw new BadRequestError('Merchant ID missing');

      const idempotencyKey = req.headers['idempotency-key'] as string;
      if (!idempotencyKey) {
        throw new BadRequestError('Idempotency-Key header is required');
      }

      const payload = req.body;
      if (!payload.amount || !payload.currency) {
        throw new BadRequestError('Amount and currency are required');
      }

      const result = await this.orchestrator.processPayment(merchantId, payload, idempotencyKey);
      
      res.status(result.status === 'CREATED' ? 201 : 200).json({
        success: result.status === 'SUCCESS',
        paymentId: result.id,
        status: result.status,
        provider: result.providerId,
        failureReason: result.failureReason,
        attempts: (result as any).attempts
      });
    } catch (error) {
      next(error);
    }
  };

  getPayment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;
      const paymentId = req.params.id as string;

      const payment = await prisma.payment.findFirst({
        where: { id: paymentId, merchantId },
        include: { attempts: true, refunds: true }
      });

      if (!payment) throw new BadRequestError('Payment not found');

      res.status(200).json({ success: true, data: payment });
    } catch (error) {
      next(error);
    }
  };

  listPayments = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const payments = await prisma.payment.findMany({
        where: { merchantId },
        orderBy: { createdAt: 'desc' },
        take: limit
      });

      res.status(200).json({ success: true, data: payments });
    } catch (error) {
      next(error);
    }
  };

  refundPayment = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;
      const paymentId = req.params.id as string;
      const { amount, reason } = req.body;
      
      if (!merchantId) throw new BadRequestError('Merchant ID missing');
      if (!amount) throw new BadRequestError('Amount is required');

      const { RefundService } = await import('../services/refund.service');
      const refundService = new RefundService();
      
      const result = await refundService.processRefund(paymentId, amount, merchantId, reason);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
