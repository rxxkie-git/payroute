import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

export class DashboardController {
  getAnalytics = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;

      const totalPayments = await prisma.payment.count({ where: { merchantId } });
      const successfulPayments = await prisma.payment.count({ where: { merchantId, status: 'SUCCESS' } });
      const failedPayments = await prisma.payment.count({ where: { merchantId, status: { in: ['FAILED', 'DECLINED'] } } });
      
      const successRate = totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0;

      // recent transactions
      const recentTransactions = await prisma.payment.findMany({
        where: { merchantId },
        orderBy: { createdAt: 'desc' },
        take: 5
      });

      // provider health
      const providers = await prisma.paymentProvider.findMany();

      res.status(200).json({
        success: true,
        data: {
          totalPayments,
          successfulPayments,
          failedPayments,
          successRate: successRate.toFixed(2),
          recentTransactions,
          providers
        }
      });
    } catch (error) {
      next(error);
    }
  };
}
