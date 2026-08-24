import { PaymentStatus } from '@prisma/client';
import { BadRequestError } from '../utils/errors';
import { prisma } from '../config/prisma';

export class PaymentStateService {
  private static allowedTransitions: Record<PaymentStatus, PaymentStatus[]> = {
    [PaymentStatus.CREATED]: [PaymentStatus.PROCESSING, PaymentStatus.FAILED, PaymentStatus.DECLINED],
    [PaymentStatus.PROCESSING]: [PaymentStatus.SUCCESS, PaymentStatus.FAILED, PaymentStatus.DECLINED],
    [PaymentStatus.SUCCESS]: [PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED],
    [PaymentStatus.PARTIALLY_REFUNDED]: [PaymentStatus.REFUNDED],
    [PaymentStatus.FAILED]: [],
    [PaymentStatus.DECLINED]: [],
    [PaymentStatus.REFUNDED]: []
  };

  static async transitionState(paymentId: string, newState: PaymentStatus): Promise<void> {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new BadRequestError('Payment not found');
    }

    const currentState = payment.status;
    const allowed = this.allowedTransitions[currentState];

    if (!allowed || !allowed.includes(newState)) {
      throw new BadRequestError(`Invalid state transition from ${currentState} to ${newState}`);
    }

    await prisma.payment.update({
      where: { id: paymentId },
      data: { status: newState }
    });
  }

  static canTransition(currentState: PaymentStatus, newState: PaymentStatus): boolean {
    const allowed = this.allowedTransitions[currentState];
    return allowed ? allowed.includes(newState) : false;
  }
}
