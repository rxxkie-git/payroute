import { prisma } from '../config/prisma';
import { providerRegistry } from '../providers/MockProviders';
import { BadRequestError } from '../utils/errors';
import { PaymentStatus, RefundStatus } from '@prisma/client';

export class RefundService {
  async processRefund(paymentId: string, amount: number, merchantId: string, reason?: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId, merchantId },
      include: { refunds: true }
    });

    if (!payment) throw new BadRequestError('Payment not found');
    if (payment.status !== PaymentStatus.SUCCESS && payment.status !== PaymentStatus.PARTIALLY_REFUNDED) {
      throw new BadRequestError('Payment is not in a refundable state');
    }

    const totalRefunded = payment.refunds.reduce((acc, r) => acc + (r.status === RefundStatus.SUCCESS ? r.amount : 0), 0);
    if (totalRefunded + amount > payment.amount) {
      throw new BadRequestError('Refund amount exceeds remaining refundable amount');
    }

    if (!payment.providerId) {
      throw new BadRequestError('Payment has no associated provider');
    }

    const provider = providerRegistry.getProvider(payment.providerId);
    
    // Create pending refund
    const refund = await prisma.refund.create({
      data: {
        paymentId: payment.id,
        amount,
        reason,
        status: RefundStatus.PENDING
      }
    });

    try {
      const response = await provider.refundPayment({
        paymentId: payment.id,
        providerTransactionId: payment.providerTransactionId || '',
        amount
      });

      if (response.success) {
        await prisma.refund.update({
          where: { id: refund.id },
          data: { status: RefundStatus.SUCCESS, providerRefundId: response.providerRefundId }
        });

        const newTotalRefunded = totalRefunded + amount;
        const newStatus = newTotalRefunded === payment.amount ? PaymentStatus.REFUNDED : PaymentStatus.PARTIALLY_REFUNDED;

        await prisma.payment.update({
          where: { id: payment.id },
          data: { status: newStatus }
        });

        return { success: true, refundId: refund.id, status: newStatus };
      } else {
        await prisma.refund.update({
          where: { id: refund.id },
          data: { status: RefundStatus.FAILED }
        });
        return { success: false, message: response.responseMessage };
      }
    } catch (error: any) {
      await prisma.refund.update({
        where: { id: refund.id },
        data: { status: RefundStatus.FAILED }
      });
      return { success: false, message: error.message };
    }
  }
}
