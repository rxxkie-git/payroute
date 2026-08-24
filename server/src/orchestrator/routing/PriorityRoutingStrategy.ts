import { PaymentProvider } from '@prisma/client';
import { RoutingStrategy } from './RoutingStrategy';

export class PriorityRoutingStrategy implements RoutingStrategy {
  route(providers: PaymentProvider[], rules: any[]): PaymentProvider[] {
    const ruleMap = new Map(rules.map(r => [r.providerId, r]));
    
    return providers.sort((a, b) => {
      const priorityA = ruleMap.get(a.code)?.priority ?? a.priority;
      const priorityB = ruleMap.get(b.code)?.priority ?? b.priority;
      return priorityA - priorityB;
    });
  }
}
