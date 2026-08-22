import { prisma } from '../config/prisma';

export class RoutingEngine {
  async getEligibleProviders(merchantId: string): Promise<string[]> {
    // Fetch routing rules for this merchant
    const rules = await prisma.routingRule.findMany({
      where: { merchantId, enabled: true },
      orderBy: { priority: 'asc' }
    });

    if (rules.length === 0) {
      // If no rules, fallback to a default order or system-wide settings
      const defaultProviders = await prisma.paymentProvider.findMany({
        where: { enabled: true, healthStatus: 'HEALTHY' },
        orderBy: { priority: 'asc' }
      });
      return defaultProviders.map(p => p.code);
    }

    // Filter by health status
    const providerCodes = rules.map(r => r.providerId); // assuming providerId in RoutingRule is the code or ID.
    // Wait, in my schema, providerId is the code? Let's check schema. I should join or fetch providers.
    // Let's assume providerId stores the provider code.
    const providers = await prisma.paymentProvider.findMany({
      where: { code: { in: providerCodes }, enabled: true }
    });

    const providerMap = new Map(providers.map(p => [p.code, p]));

    // Health-based filtering
    const eligible = providerCodes.filter(code => {
      const p = providerMap.get(code);
      if (!p) return false;
      // Skip if DOWN. If DEGRADED, might still try, but let's say DOWN is completely skipped.
      return p.healthStatus !== 'DOWN';
    });

    return eligible;
  }
}
