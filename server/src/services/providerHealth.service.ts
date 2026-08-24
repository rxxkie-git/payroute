import { prisma } from '../config/prisma';
import { CircuitBreaker } from '../orchestrator/CircuitBreaker';
import { ProviderHealth } from '@prisma/client';

export class ProviderHealthService {
  private circuitBreaker = new CircuitBreaker();

  async getHealthStatus() {
    const providers = await prisma.paymentProvider.findMany();
    const result = [];

    for (const p of providers) {
      const circuitState = await this.circuitBreaker.getState(p.code);
      let calculatedHealth: ProviderHealth = ProviderHealth.HEALTHY;

      if (circuitState === 'OPEN') {
        calculatedHealth = ProviderHealth.DOWN;
      } else if (circuitState === 'HALF_OPEN') {
        calculatedHealth = ProviderHealth.DEGRADED;
      }

      if (p.healthStatus !== calculatedHealth || p.circuitState !== circuitState) {
        await prisma.paymentProvider.update({
          where: { id: p.id },
          data: { healthStatus: calculatedHealth, circuitState }
        });
      }

      result.push({
        ...p,
        healthStatus: calculatedHealth,
        circuitState
      });
    }

    return result;
  }
}
