import { PaymentProvider, ProviderHealth } from '@prisma/client';
import { RoutingStrategy } from './RoutingStrategy';

export class HealthAwareRoutingStrategy implements RoutingStrategy {
  constructor(private baseStrategy: RoutingStrategy) {}

  route(providers: PaymentProvider[], rules: any[]): PaymentProvider[] {
    // Filter out DOWN providers completely
    const healthyProviders = providers.filter(p => p.healthStatus !== ProviderHealth.DOWN);
    
    // Sort via base strategy
    const sorted = this.baseStrategy.route(healthyProviders, rules);
    
    // Push DEGRADED providers to the end
    return sorted.sort((a, b) => {
      if (a.healthStatus === ProviderHealth.DEGRADED && b.healthStatus === ProviderHealth.HEALTHY) return 1;
      if (a.healthStatus === ProviderHealth.HEALTHY && b.healthStatus === ProviderHealth.DEGRADED) return -1;
      return 0;
    });
  }
}
