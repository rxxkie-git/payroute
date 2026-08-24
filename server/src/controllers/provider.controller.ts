import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middleware/auth.middleware';

export class ProviderController {
  getProviders = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { ProviderHealthService } = await import('../services/providerHealth.service');
      const healthService = new ProviderHealthService();
      const providers = await healthService.getHealthStatus();
      
      // Sort by priority just in case
      providers.sort((a, b) => a.priority - b.priority);

      res.status(200).json({ success: true, data: providers });
    } catch (error) {
      next(error);
    }
  };

  getRoutingRules = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;
      const rules = await prisma.routingRule.findMany({
        where: { merchantId },
        orderBy: { priority: 'asc' }
      });
      res.status(200).json({ success: true, data: rules });
    } catch (error) {
      next(error);
    }
  };

  updateRoutingRules = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const merchantId = req.user?.merchantId;
      if (!merchantId) throw new Error('Missing merchant ID');
      
      const { rules } = req.body; 
      // rules is array of { id?, providerId, priority, enabled }

      await prisma.$transaction(async (tx) => {
        // Simple approach: delete existing, create new
        await tx.routingRule.deleteMany({ where: { merchantId } });
        
        for (const rule of rules) {
          await tx.routingRule.create({
            data: {
              merchantId,
              providerId: rule.providerId,
              priority: rule.priority,
              enabled: rule.enabled
            }
          });
        }
      });

      res.status(200).json({ success: true });
    } catch (error) {
      next(error);
    }
  };
}
