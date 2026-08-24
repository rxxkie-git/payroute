import { prisma } from '../config/prisma';
import { RoutingStrategy } from './routing/RoutingStrategy';
import { PriorityRoutingStrategy } from './routing/PriorityRoutingStrategy';
import { HealthAwareRoutingStrategy } from './routing/HealthAwareRoutingStrategy';
import { CircuitBreaker } from './CircuitBreaker';

export class RoutingEngine {
  private strategy: RoutingStrategy;
  private circuitBreaker: CircuitBreaker;

  constructor() {
    this.strategy = new HealthAwareRoutingStrategy(new PriorityRoutingStrategy());
    this.circuitBreaker = new CircuitBreaker();
  }

  async getEligibleProviders(merchantId: string): Promise<string[]> {
    const rules = await prisma.routingRule.findMany({
      where: { merchantId, enabled: true },
      orderBy: { priority: 'asc' }
    });

    const providerCodes = rules.length > 0 
      ? rules.map(r => r.providerId)
      : (await prisma.paymentProvider.findMany({ where: { enabled: true } })).map(p => p.code);

    const providers = await prisma.paymentProvider.findMany({
      where: { code: { in: providerCodes }, enabled: true }
    });

    // Strategy routing
    const routedProviders = this.strategy.route(providers, rules);

    // Apply circuit breaker checks
    const eligible: string[] = [];
    for (const p of routedProviders) {
      if (await this.circuitBreaker.canExecute(p.code)) {
        eligible.push(p.code);
      }
    }

    return eligible;
  }
}
